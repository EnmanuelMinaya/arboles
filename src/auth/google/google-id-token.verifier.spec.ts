import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { GoogleIdTokenVerifier } from './google-id-token.verifier.js';

const verifyIdToken = vi.hoisted(() => vi.fn());

vi.mock('google-auth-library', () => ({
  OAuth2Client: class {
    verifyIdToken = verifyIdToken;
  },
}));

async function build(clientIds = 'id-a, id-b') {
  const moduleRef = await Test.createTestingModule({
    providers: [
      GoogleIdTokenVerifier,
      {
        provide: ConfigService,
        useValue: {
          get: (key: string) =>
            key === 'GOOGLE_CLIENT_IDS' ? clientIds : undefined,
        },
      },
    ],
  }).compile();
  return moduleRef.get(GoogleIdTokenVerifier);
}

const payload = {
  sub: 'sub-1',
  email: 'ana@example.com',
  email_verified: true,
  name: 'Ana Perez',
};

describe('GoogleIdTokenVerifier', () => {
  beforeEach(() => {
    verifyIdToken.mockReset();
  });

  it('passes the token and the configured audiences (trimmed, no empties)', async () => {
    verifyIdToken.mockResolvedValue({ getPayload: () => payload });
    const verifier = await build('id-a, id-b');
    await verifier.verify('tok');
    expect(verifyIdToken).toHaveBeenCalledWith({
      idToken: 'tok',
      audience: ['id-a', 'id-b'],
    });
  });

  it('drops empty entries from GOOGLE_CLIENT_IDS', async () => {
    verifyIdToken.mockResolvedValue({ getPayload: () => payload });
    const verifier = await build(' id-a ,, ,id-b,');
    await verifier.verify('tok');
    expect(verifyIdToken).toHaveBeenCalledWith({
      idToken: 'tok',
      audience: ['id-a', 'id-b'],
    });
  });

  it('maps the payload to { sub, email, name }', async () => {
    verifyIdToken.mockResolvedValue({ getPayload: () => payload });
    const verifier = await build();
    await expect(verifier.verify('tok')).resolves.toEqual({
      sub: 'sub-1',
      email: 'ana@example.com',
      name: 'Ana Perez',
    });
  });

  it.each([undefined, '', '   '])(
    'falls back to the email local part when name is %j',
    async (name) => {
      verifyIdToken.mockResolvedValue({
        getPayload: () => ({ ...payload, name }),
      });
      const verifier = await build();
      const identity = await verifier.verify('tok');
      expect(identity.name).toBe('ana');
    },
  );

  const invalid: [string, () => Promise<unknown>][] = [
    ['verifyIdToken rejects', () => Promise.reject(new Error('expired'))],
    [
      'the payload is missing',
      () => Promise.resolve({ getPayload: () => undefined }),
    ],
    [
      'sub is missing',
      () =>
        Promise.resolve({ getPayload: () => ({ ...payload, sub: undefined }) }),
    ],
    [
      'email is missing',
      () =>
        Promise.resolve({
          getPayload: () => ({ ...payload, email: undefined }),
        }),
    ],
    [
      'email_verified is false',
      () =>
        Promise.resolve({
          getPayload: () => ({ ...payload, email_verified: false }),
        }),
    ],
    [
      'email_verified is missing',
      () =>
        Promise.resolve({
          getPayload: () => ({ ...payload, email_verified: undefined }),
        }),
    ],
  ];

  it.each(invalid)(
    'throws UnauthorizedException when %s',
    async (_label, impl) => {
      verifyIdToken.mockImplementation(impl);
      const verifier = await build();
      const error = await verifier.verify('tok').catch((e: unknown) => e);
      expect(error).toBeInstanceOf(UnauthorizedException);
      expect((error as UnauthorizedException).message).toBe(
        'Invalid Google ID token',
      );
    },
  );
});

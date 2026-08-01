/**
 * The two screens a visitor sees before (or instead of) the document.
 *
 * Both are Server Components with plain forms, so a shared link works with
 * JavaScript disabled and on whatever browser a 66-year-old buyer happens to
 * have open.
 *
 * Neither screen ever says which check failed. "Wrong passcode" and "no such
 * link" and "this was withdrawn yesterday" are the same sentence, because the
 * difference between them is information the sender did not agree to publish.
 */

import {
  Alert,
  Button,
  Card,
  CardBody,
  Field,
  Input,
  PageContainer,
  Stack,
} from '@/components/ui';

import { submitSharePasscodeAction } from './actions';
import { SHARE_DENIED_MESSAGE } from './types';

export interface ShareGateProps {
  token: string;
  /** Renders the print variant of the destination. */
  print?: boolean;
  /** Shown after a failed attempt. Always the same words. */
  denied?: boolean;
}

export function ShareGate({ token, print = false, denied = false }: ShareGateProps) {
  return (
    <PageContainer className="max-w-lg">
      <Stack>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink-strong">
            A confidential document has been shared with you
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            The person who sent this link may have given you a passcode. If they
            did, enter it below. If they did not, just continue.
          </p>
        </div>

        {denied ? (
          <Alert tone="critical" title="This link did not open">
            {SHARE_DENIED_MESSAGE} Ask the person who sent it to check the link
            or send a new one.
          </Alert>
        ) : null}

        <Card>
          <CardBody>
            <form action={submitSharePasscodeAction} className="space-y-4">
              <input type="hidden" name="token" value={token} />
              {print ? <input type="hidden" name="print" value="1" /> : null}

              <Field
                label="Passcode"
                hint="Leave this empty if you were not given one."
                htmlFor="share-passcode"
              >
                <Input
                  id="share-passcode"
                  name="passcode"
                  type="password"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder="Optional"
                />
              </Field>

              <Button type="submit" size="lg" block>
                Open the document
              </Button>
            </form>
          </CardBody>
        </Card>

        <p className="text-2xs leading-relaxed text-ink-faint">
          Opening this document is recorded, including the time and the network
          address the request came from. The document may be watermarked with
          your details. Please do not forward it.
        </p>
      </Stack>
    </PageContainer>
  );
}

/**
 * The terminal state, for a link that has definitively finished — reached from
 * the print route, where a retry form would be pointless.
 */
export function ShareDenied({ token }: { token?: string }) {
  return (
    <PageContainer className="max-w-lg">
      <Stack>
        <h1 className="text-xl font-semibold tracking-tight text-ink-strong">
          This link is not available
        </h1>

        <Alert tone="critical">{SHARE_DENIED_MESSAGE}</Alert>

        <p className="text-sm leading-relaxed text-ink-muted">
          Nothing is wrong with your computer. Ask the person who sent the link
          to send you a new one.
        </p>

        {token ? (
          <form action={submitSharePasscodeAction}>
            <input type="hidden" name="token" value={token} />
            <Button type="submit" variant="secondary">
              Try again
            </Button>
          </form>
        ) : null}
      </Stack>
    </PageContainer>
  );
}

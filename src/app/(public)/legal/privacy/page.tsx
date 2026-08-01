import type { Metadata } from 'next';
import Link from 'next/link';

import { Alert, Card, CardBody } from '@/components/ui';
import { Prose, Section, SectionIntro } from '@/features/marketing';
import { formatDate } from '@/lib/format';

const EFFECTIVE_DATE = '2026-08-01';

export const metadata: Metadata = {
  title: 'Privacy Notice',
  description:
    'What Handover collects, why, who it is shared with, how long it is kept, and how to get all of it back or delete it. Your business information is never used to train a model.',
  alternates: { canonical: '/legal/privacy' },
};

export default function PrivacyPage() {
  return (
    <Section space="roomy" divided={false} aria-labelledby="privacy-heading">
      <SectionIntro
        id="privacy-heading"
        eyebrow={`In effect from ${formatDate(EFFECTIVE_DATE, 'long')}`}
        title="Privacy Notice"
        lede="You are about to describe your business more honestly than you have ever written it down. This page says exactly what happens to that."
      />

      <Alert tone="info" title="The four things most people want to know" className="mt-8 max-w-3xl">
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>Your business information is never used to train an AI model.</li>
          <li>It is never sold, and never pooled with other customers&rsquo; data.</li>
          <li>
            Only you and the people you invite can see it, and you set what each
            of them can see.
          </li>
          <li>
            You can export all of it, or delete all of it, at any time, from
            inside the product.
          </li>
        </ul>
      </Alert>

      <Card className="mt-8 max-w-3xl">
        <CardBody padding="roomy">
          <Prose>
            <h2>1. What this covers</h2>
            <p>
              This notice covers the Handover website, the free scorecard, and
              the Handover application. It sits alongside the{' '}
              <Link href="/legal/terms">Terms of Service</Link> and the{' '}
              <Link href="/legal/disclaimer">Disclaimer</Link>.
            </p>

            <h2>2. The free scorecard collects nothing</h2>
            <p>
              The twelve-question scorecard runs entirely in your browser. Your
              answers are held in your browser&rsquo;s local storage on your own
              device, the scoring arithmetic runs on your device, and no answer is
              transmitted to Handover or to anyone else.
            </p>
            <p>
              If you enter an email address on the result page, that address is
              written to the same local storage and nothing more happens. There
              is no email service connected to that form. No message is sent, no
              list is created, and nobody will contact you. Clearing your browser
              data removes all of it, and Handover will never have had a copy.
            </p>

            <h2>3. What the application collects</h2>
            <dl>
              <dt>Account information</dt>
              <dd>
                Your email address, and a display name if you give one. Sign-in
                is by a one-time code sent to your email; we do not store a
                password because there is not one.
              </dd>

              <dt>Business information</dt>
              <dd>
                Everything you tell the interview: your answers, the facts
                recorded from them, the exact sentences you said them in,
                financial figures you enter or upload, and details about
                customers, employees, vendors, contracts and systems. This is the
                substance of the product and it is the most sensitive thing here.
              </dd>

              <dt>Documents you upload</dt>
              <dd>
                Financial statements, leases, agreements and anything else you
                attach as evidence.
              </dd>

              <dt>Collaboration records</dt>
              <dd>
                Who you invited, what role you gave them, comments, and an
                activity log of what changed and who changed it.
              </dd>

              <dt>Share-link access logs</dt>
              <dd>
                When someone opens a document you shared: the time, whether
                access was granted or denied, and the requesting IP address and
                browser. This exists so you can prove who saw what, which matters
                in a sale.
              </dd>

              <dt>Operational records</dt>
              <dd>
                Ordinary server logs, and a record of each AI call — which model,
                how many tokens, how long it took, whether it succeeded. These
                keep the service running and its costs visible.
              </dd>
            </dl>
            <p>
              <strong>What we ask you not to give us.</strong> Do not enter
              passwords, PINs, alarm codes, bank credentials, API keys or
              recovery phrases. No field in Handover is designed to hold one, the
              interview is instructed to refuse them if offered, and it asks who
              controls a system and how that control transfers instead.
            </p>

            <h2>4. Why we hold it</h2>
            <p>
              To run the service you asked for: conduct the interview, record the
              facts, compute your figures, generate your documents, show them to
              the people you have granted access to, keep the audit trail a sale
              needs, and support you when something goes wrong. We also use
              aggregate, non-identifying counts — how many interviews were
              completed, how long they take — to understand whether the product
              works. Nothing in that aggregate identifies a business.
            </p>

            <h2>5. Artificial intelligence, specifically</h2>
            <p>
              Handover sends interview text to a large language model, through a
              gateway, to phrase the next question and to write prose for your
              documents. That is the only purpose.
            </p>
            <ul>
              <li>
                <strong>Your content is not used to train any model,</strong> by
                us or by the model provider.
              </li>
              <li>
                The model never computes a business figure. Every number is
                produced by deterministic code from your recorded facts.
              </li>
              <li>
                The product can run its interview without any model at all, and
                the public demo never calls one.
              </li>
            </ul>

            <h2>6. Who else sees it</h2>
            <p>
              <strong>People you invite.</strong> Only the people you add to your
              business, at the level of access you set, and you can revoke any of
              them at any time. An advisor sees a client business only when that
              client has granted access.
            </p>
            <p>
              <strong>People you share a document with.</strong> Whatever
              document you shared, at the disclosure stage you chose, until the
              link expires or you revoke it.
            </p>
            <p>
              <strong>Service providers, under contract.</strong> Hosting and
              application delivery; the managed Postgres database and
              authentication service that store your data; and the AI gateway and
              model provider that process interview text. Each is bound to use the
              data only to provide its service to us.
            </p>
            <p>
              <strong>Nobody else.</strong> We do not sell your information, we do
              not rent it, we do not share it with advertisers or data brokers,
              and there is no advertising or third-party analytics tracking on
              this site.
            </p>
            <p>
              We would disclose information if we were legally required to. If
              that happens and we are permitted to tell you, we will.
            </p>

            <h2>7. Security</h2>
            <p>
              Data is encrypted in transit and at rest. Access is enforced at the
              database itself by row-level security, so a request can only ever
              read rows belonging to a business the requester is a member of —
              the rule does not depend on the application getting a check right.
              There is no all-powerful service credential in the system;
              privileged operations go through narrow, audited database functions
              that do one specific thing each. Share links store only a hash of
              the token and of any passcode, never the value itself, and repeated
              wrong passcodes lock the link.
            </p>
            <p>
              No system is perfect. If a breach affects your data we will tell you
              promptly, and describe what happened and what we are doing about it.
            </p>

            <h2>8. How long it is kept</h2>
            <p>
              Your business data is kept while your account is open, because the
              point of the product is that the record persists between sittings
              and between years. When you delete your data it is removed from the
              live systems immediately and from encrypted backups within 35 days,
              after which it is gone. Ordinary server logs are kept for 30 days.
              Share-link access logs are kept as long as the business is open,
              because their value is being able to show who saw what, long after.
            </p>

            <h2>9. What you can do</h2>
            <ul>
              <li>
                <strong>Get it all.</strong> Export everything — facts, answers,
                documents, versions — in a form you can read without Handover,
                from inside the product.
              </li>
              <li>
                <strong>Correct it.</strong> Change any answer. The old value is
                kept as superseded rather than overwritten, so the record of what
                changed and when survives.
              </li>
              <li>
                <strong>Delete it.</strong> Delete your data and your account.
                This is permanent.
              </li>
              <li>
                <strong>Restrict it.</strong> Remove a collaborator, revoke an
                advisor&rsquo;s access, or revoke a share link, at any time.
              </li>
            </ul>
            <p>
              If you are a California resident, you have rights under the CCPA and
              CPRA to know, delete, correct, and opt out of sale or sharing — we
              do not sell or share personal information as those laws define it,
              and we will not discriminate against you for exercising a right. If
              you are in the EU or the UK, you have rights of access,
              rectification, erasure, restriction, portability and objection under
              the GDPR; our lawful basis is performance of our contract with you,
              and our legitimate interest in keeping the service secure.
            </p>
            <p>
              Most of these you can exercise yourself in the product, immediately.
              For anything you cannot, write to us and we will act within 30 days.
            </p>

            <h2>10. Cookies</h2>
            <p>
              Handover sets a session cookie so you stay signed in, and stores your
              light or dark theme choice in your browser. That is all. There are no
              advertising cookies, no third-party trackers, and no cross-site
              analytics, which is why there is no cookie banner asking you to
              consent to any.
            </p>

            <h2>11. Children</h2>
            <p>
              Handover is a business tool for adults and is not directed at anyone
              under 18. We do not knowingly collect information from children.
            </p>

            <h2>12. Where data is held</h2>
            <p>
              Data is stored and processed in the United States. If you use
              Handover from outside the United States, you are sending your
              information there.
            </p>

            <h2>13. Changes</h2>
            <p>
              If we change this notice materially we will give notice by email and
              in the product at least 30 days before it takes effect, and the date
              at the top of this page will change.
            </p>
          </Prose>
        </CardBody>
      </Card>
    </Section>
  );
}

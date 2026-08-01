import type { Metadata } from 'next';
import Link from 'next/link';

import { Alert, Card, CardBody } from '@/components/ui';
import { Prose, Section, SectionIntro } from '@/features/marketing';
import { formatDate } from '@/lib/format';

const EFFECTIVE_DATE = '2026-08-01';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'The terms you agree to when you use Handover: what we provide, what you own, how billing works, and the limits on what the product can be relied on for.',
  alternates: { canonical: '/legal/terms' },
};

export default function TermsPage() {
  return (
    <Section space="roomy" divided={false} aria-labelledby="terms-heading">
      <SectionIntro
        id="terms-heading"
        eyebrow={`In effect from ${formatDate(EFFECTIVE_DATE, 'long')}`}
        title="Terms of Service"
        lede="Written to be read. If a clause below is unclear, that is a defect and we would rather fix the wording than rely on it."
      />

      <Alert tone="info" title="Read this alongside two other pages" className="mt-8 max-w-3xl">
        <p>
          The <Link href="/legal/disclaimer">Disclaimer</Link> sets out what
          Handover is and is not — it controls on that question. The{' '}
          <Link href="/legal/privacy">Privacy Notice</Link> sets out what
          happens to your information. Together the three are the whole
          agreement.
        </p>
      </Alert>

      <Card className="mt-8 max-w-3xl">
        <CardBody padding="roomy">
          <Prose>
            <h2>1. Who these terms are between</h2>
            <p>
              These terms are between you — the person using Handover, and the
              business you use it for — and Handover, the provider of the
              service. If you are using Handover on behalf of a company, you are
              confirming that you are authorized to accept these terms for it,
              and &ldquo;you&rdquo; means both you and that company.
            </p>
            <p>
              Handover is built for owners and advisors of established United
              States small businesses. You must be at least 18 years old to use
              it.
            </p>

            <h2>2. What Handover provides</h2>
            <p>
              A structured interview about your business; a record of your
              answers as individual facts with the source of each one; a
              readiness score computed from those facts by published rules; a set
              of derived analyses; and a set of generated documents.
            </p>
            <p>
              Handover does not provide professional services of any kind. It is
              not a law firm, an accounting firm, a valuation firm, a business
              broker or an investment adviser, and using it does not create an
              attorney-client, accountant-client, fiduciary or agency
              relationship. What the product can and cannot be relied on for is
              set out in the <Link href="/legal/disclaimer">Disclaimer</Link>,
              which forms part of these terms.
            </p>

            <h2>3. Your account</h2>
            <p>
              Sign-in is by a one-time code sent to your email address. You are
              responsible for keeping access to that mailbox secure, and for
              everything done under your account. Tell us promptly if you think
              someone else has got in.
            </p>
            <p>
              You may invite other people to your business — a bookkeeper, an
              operations lead, a CPA, a broker — and set what each of them can
              see and do. You are responsible for who you invite and for what
              you give them access to. You can remove anyone at any time.
            </p>

            <h2>4. Your content, and who owns what</h2>
            <p>
              <strong>You own your content.</strong> Your answers, the documents
              you upload, the facts recorded from them, and every document
              Handover generates for your business belong to you. Nothing in
              these terms transfers ownership of any of it to us.
            </p>
            <p>
              You grant Handover a limited licence to store, process and display
              your content strictly for the purpose of operating the service for
              you — running the interview, computing your figures, generating
              your documents, and showing them to the people you have granted
              access to. That licence exists so the product can function, it
              extends no further, and it ends when you delete the content.
            </p>
            <p>
              <strong>We do not train models on your business information.</strong>{' '}
              Your content is not used to train or fine-tune any model, is not
              pooled with other customers&rsquo; data, and is not sold or
              licensed to anyone.
            </p>
            <p>
              Handover owns the service itself: the software, the interview
              design, the taxonomy of facts, the scoring rules, the document
              templates, and the site. You may use all of it for your own
              business, and you may share the documents it produces with your
              own advisors and with prospective buyers. You may not resell the
              service, copy the templates or scoring rules into a competing
              product, or scrape the site.
            </p>

            <h2>5. What you are responsible for</h2>
            <ul>
              <li>
                The accuracy of what you enter. Handover verifies nothing. Every
                figure it produces is only as good as the answers behind it.
              </li>
              <li>
                Having the right to upload what you upload, and to share what you
                share.
              </li>
              <li>
                Reviewing any document before you show it to a buyer, a lender or
                an advisor. You are the author of anything you send.
              </li>
              <li>
                Getting your own legal, tax, accounting and valuation advice
                before acting on anything in the product.
              </li>
            </ul>
            <p>
              You must not enter credentials of any kind. Handover will never ask
              for a password, a PIN, an alarm code, a bank login, an API key or a
              recovery phrase, and the interview is instructed to refuse them if
              they are offered. It asks who controls a system and how that
              control transfers instead. Do not put secrets in an answer field.
            </p>
            <p>
              You must not use Handover to break the law, to misrepresent a
              business to a buyer or a lender, to store other people&rsquo;s
              personal information beyond what the interview asks for, or to
              attack, reverse-engineer or overload the service.
            </p>

            <h2>6. Sharing documents with third parties</h2>
            <p>
              The service can generate links that let someone outside your
              business read a specific document at a specific disclosure stage,
              optionally behind a passcode and an expiry date, with a log of who
              opened it. These are controls to help you manage a process. They
              are not a guarantee of confidentiality: anything a person can read,
              they can copy. Decide what to disclose, and when, with your
              attorney and your broker.
            </p>

            <h2>7. Fees, billing and refunds</h2>
            <p>
              <strong>
                This build of Handover does not take payment. There is no card
                form anywhere in the product, no payment processor is connected,
                and nothing you click will charge you.
              </strong>{' '}
              Plan buttons take you to sign in. The terms in this section
              describe how billing is intended to work when it is switched on,
              and they take effect only at that point.
            </p>
            <ul>
              <li>
                <strong>Exit Interview — $499, once, per business.</strong>{' '}
                Charged at purchase. Refundable in full within 30 days of
                purchase, for any reason, including after you have read
                everything it produced.
              </li>
              <li>
                <strong>Keep Current — $99 per month.</strong> Charged monthly in
                advance, cancellable at any time. Cancelling stops the next
                charge; the period you have already paid for runs to its end. We
                do not refund part-months.
              </li>
              <li>
                <strong>Advisor seat — $1,499 per seat, per year.</strong>{' '}
                Charged annually in advance. Refundable pro rata for whole unused
                months if you cancel mid-term. A seat is one named person.
              </li>
            </ul>
            <p>
              If you stop paying for Keep Current, you keep read, print and export
              access to every document version that existed when the subscription
              ended. What stops is the refreshing, not your access to your own
              work.
            </p>
            <p>
              Prices are in US dollars and exclude any sales tax that applies
              where you are. We will give at least 30 days&rsquo; notice by email
              before changing a price you are already paying.
            </p>

            <h2>8. Availability</h2>
            <p>
              We aim to keep the service running and will give notice of planned
              maintenance where we reasonably can, but we do not commit to a
              specific uptime figure and the service is provided as it is. Parts
              of it depend on third parties — hosting, database, email delivery
              and a language-model provider — and an outage at one of those can
              take a feature down. The interview has a mode that runs without the
              language model, and the public demo never calls one.
            </p>

            <h2>9. Ending it</h2>
            <p>
              You can stop using Handover at any time, export everything, and
              delete your data from within the product. Deleting your data is
              permanent — we do not keep a shadow copy.
            </p>
            <p>
              We may suspend or end your access if you materially breach these
              terms, if we are required to by law, or if the service is
              discontinued. If we discontinue the service we will give at least
              90 days&rsquo; notice, keep export working throughout, and refund
              the unused part of anything you have prepaid.
            </p>

            <h2>10. Disclaimer of warranties</h2>
            <p>
              To the fullest extent the law allows, Handover is provided
              &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without
              warranties of any kind, express or implied, including any implied
              warranty of merchantability, fitness for a particular purpose,
              accuracy, or non-infringement.
            </p>
            <p>
              We specifically do not warrant that the service will produce a
              correct score, a correct value range, a correct estimate of tax or
              proceeds, or a document free of errors; that your business will
              sell, sell at any price, or sell at all; or that any buyer, lender
              or authority will accept anything the product produces.
            </p>

            <h2>11. Limitation of liability</h2>
            <p>
              To the fullest extent the law allows, Handover is not liable for
              indirect, incidental, special, consequential, exemplary or punitive
              damages, or for lost profits, lost business value, a failed or
              delayed transaction, a price achieved or not achieved, lost data, or
              loss of goodwill — whether or not we were told such losses were
              possible.
            </p>
            <p>
              Our total liability for any claim relating to the service is
              limited to the amount you paid Handover in the twelve months before
              the event giving rise to the claim.
            </p>
            <p>
              Some states do not allow certain exclusions or limitations. Where
              that is so, the exclusions and limitations above apply only to the
              extent permitted, and nothing here limits liability for fraud or
              for anything else that cannot lawfully be limited.
            </p>

            <h2>12. Indemnity</h2>
            <p>
              You will defend and indemnify Handover against claims brought by a
              third party arising from your use of the service in breach of these
              terms, from content you entered that you had no right to enter, or
              from a document you shared with someone.
            </p>

            <h2>13. Changes to these terms</h2>
            <p>
              We may change these terms. If a change is material we will give
              notice by email and inside the product at least 30 days before it
              takes effect, and the date at the top of this page will change. If
              you do not accept a change, stop using the service before it takes
              effect and ask for a refund of anything prepaid and unused.
            </p>

            <h2>14. Governing law and disputes</h2>
            <p>
              These terms are governed by the laws of the State of Delaware,
              without regard to its conflict-of-laws rules, and the state and
              federal courts located in Delaware have exclusive jurisdiction. If
              you are a consumer in a jurisdiction whose law gives you a
              non-waivable right to bring a claim elsewhere, this clause does not
              take that away.
            </p>
            <p>
              Before filing anything, write to us and describe the problem. Most
              disputes are a misunderstanding about what the product claimed to
              do, and we would rather fix that than argue about it.
            </p>

            <h2>15. Everything else</h2>
            <p>
              These terms, with the{' '}
              <Link href="/legal/disclaimer">Disclaimer</Link> and the{' '}
              <Link href="/legal/privacy">Privacy Notice</Link>, are the entire
              agreement between us about the service. If a clause is held
              unenforceable, the rest stands. Not enforcing a clause once does not
              waive it. You may not transfer these terms to someone else without
              our consent; we may transfer them to a successor of the business,
              on notice to you.
            </p>
          </Prose>
        </CardBody>
      </Card>
    </Section>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';

import { Alert, Card, CardBody } from '@/components/ui';
import { Prose, Section, SectionIntro } from '@/features/marketing';
import { formatDate } from '@/lib/format';

const EFFECTIVE_DATE = '2026-08-01';

export const metadata: Metadata = {
  title: 'Disclaimer — what Handover is and is not',
  description:
    'Handover produces education and preparation material. It is not investment, legal, tax, accounting or valuation advice, and its indicative value ranges are illustrative scenarios, not an appraisal.',
  alternates: { canonical: '/legal/disclaimer' },
  robots: { index: true, follow: true },
};

export default function DisclaimerPage() {
  return (
    <Section space="roomy" divided={false} aria-labelledby="disclaimer-heading">
      <SectionIntro
        id="disclaimer-heading"
        eyebrow={`In effect from ${formatDate(EFFECTIVE_DATE, 'long')}`}
        title="What Handover is, and what it is not"
        lede="This page is not boilerplate. It is the most important thing on the site, because the product produces numbers that look like advice and are not."
      />

      <Alert
        tone="caution"
        title="The short version"
        className="mt-8 max-w-3xl"
      >
        <p>
          Handover produces <strong>education and preparation material</strong>.
          It is not investment advice, legal advice, tax advice, accounting
          advice, or a valuation. Nothing it produces is an appraisal, a
          fairness opinion, a quality-of-earnings report, or a solvency opinion.
          Indicative value ranges are illustrative scenarios built from
          information you supplied. They are not a determination of what your
          business is worth, and no one should rely on them as one.
        </p>
      </Alert>

      <Card className="mt-8 max-w-3xl">
        <CardBody padding="roomy">
          <Prose>
            <h2>1. What Handover actually does</h2>
            <p>
              Handover asks you structured questions about your business,
              records your answers as individual facts, applies published rules
              to those facts to produce a readiness score and a set of derived
              figures, and writes documents that organize and present them. That
              is the whole of it.
            </p>
            <p>
              Everything in the product is downstream of what you tell it. If an
              answer is wrong, incomplete, out of date, or optimistic, every
              figure and every document built on that answer inherits the
              problem. Handover cannot detect that your revenue figure is a year
              old, that the customer you described as a contract is a handshake,
              or that an expense you called personal is not. It can only ask,
              record what you said, and show you where each number came from.
            </p>

            <h2>2. This is not professional advice</h2>
            <p>
              Handover is not a law firm, an accounting firm, a registered
              investment adviser, a broker-dealer, a business broker, a
              certified valuation analyst, or an appraisal firm. No one at
              Handover is acting as your attorney, your accountant, your fiduciary
              or your agent, and using the product does not create any of those
              relationships.
            </p>
            <p>Specifically, nothing Handover produces is:</p>
            <ul>
              <li>
                <strong>Investment advice.</strong> Nothing here is a
                recommendation to buy, sell, hold or price any business, security
                or interest, or an offer or solicitation to do so.
              </li>
              <li>
                <strong>Legal advice.</strong> Statements about contracts,
                assignability, licences, permits, employment documents,
                non-competes, entity structure or liability are general
                information. Law differs by state and by industry, and it
                changes. Ask a licensed attorney in your jurisdiction.
              </li>
              <li>
                <strong>Tax advice.</strong> Any figure described as an estimate
                of tax — including in a net-proceeds walk — uses simplified
                assumptions and does not consider your entity type, your basis,
                your state, your other income, instalment treatment, or anything
                else that determines what you would actually owe. Ask a CPA or a
                tax attorney.
              </li>
              <li>
                <strong>Accounting or assurance work.</strong> Handover does not
                audit, review or compile financial statements, and it performs no
                verification of anything you enter. Nothing it produces is
                prepared in accordance with GAAP or with any attestation
                standard.
              </li>
              <li>
                <strong>A valuation or an appraisal.</strong> See section 3.
              </li>
            </ul>

            <h2>3. Indicative value ranges are illustrative scenarios</h2>
            <p>
              Where Handover shows a value range, a multiple, a normalized
              earnings figure, or an estimate of net proceeds, that figure is an
              arithmetic illustration: it applies a stated multiple range to a
              stated earnings figure derived from information you supplied, under
              assumptions the product displays alongside the result.
            </p>
            <p>
              It is <strong>not</strong> an appraisal and must not be described
              as one, used as one, or presented to a third party as one. In
              particular, do not use anything Handover produces:
            </p>
            <ul>
              <li>
                as a valuation for gift, estate, income or property tax purposes,
                or for any filing with a tax authority;
              </li>
              <li>
                for financial reporting, purchase price allocation, impairment
                testing, or an ESOP;
              </li>
              <li>
                in litigation, a divorce, a shareholder dispute, a buy-sell
                agreement trigger, or any other matter where a valuation is
                required;
              </li>
              <li>
                as support for a loan application, an SBA submission, or any
                representation to a lender or an insurer.
              </li>
            </ul>
            <p>
              Each of those requires a valuation prepared by a credentialed
              appraiser under a recognized standard, and the appraiser will reach
              their own conclusion using their own methods. A real transaction
              price is determined by a real buyer, in a real negotiation, after
              their own diligence, and it is routinely different from any
              modelled range — in both directions.
            </p>

            <h2>4. The readiness score is an opinion expressed as a number</h2>
            <p>
              The score is produced by fixed, published rules applied to your
              facts: eight weighted pillars, defined metrics, and defined bands.
              It is deterministic and traceable — you can open any number and see
              which answers produced it — but the choice of pillars, weights and
              bands is a judgement about what buyers tend to care about. It is
              not a measurement of an objective quantity, it is not standardized
              across the industry, and no buyer or lender is bound by it.
            </p>
            <p>
              A high score does not mean your business will sell, will sell
              quickly, or will sell at any particular price. A low score does not
              mean it will not. The score is a way of directing your attention.
            </p>

            <h2>5. Benchmarks come from third parties</h2>
            <p>
              External statistics shown in the product and on this website are
              transcribed from published third-party sources and are displayed
              with the source name, the period the figure describes, and the
              sample size where the source states one. Handover did not collect
              that data, has not audited it, and does not warrant it. Sources use
              different definitions and different populations; where two figures
              are shown side by side, they are not subtracted from one another
              and should not be read as though they measure the same thing.
            </p>

            <h2>6. The role of the language model</h2>
            <p>
              Handover uses a large language model to conduct the interview and
              to write prose. The model does not compute any business figure and
              does not decide what is true. Every number — the score, the
              concentration measures, the earnings, the value range, the net
              proceeds — is produced by ordinary deterministic code from your
              recorded facts.
            </p>
            <p>
              Language models nevertheless make mistakes. A question may be
              phrased poorly, an answer may be summarized inaccurately, and
              generated prose may contain errors. Read what the product writes
              before you rely on it, and certainly before you show it to a buyer.
              You are responsible for the content of any document you share.
            </p>

            <h2>7. Forward-looking statements</h2>
            <p>
              Anything in the product that describes what might happen — expected
              score improvement from an action, the value impact of closing a
              gap, projected proceeds, likely buyer behaviour — is a scenario, not
              a forecast and not a promise. Actual outcomes depend on the
              economy, your industry, credit conditions, the specific buyer, and
              a great many things nobody controls.
            </p>

            <h2>8. No outcome is promised</h2>
            <p>
              Handover does not promise that your business will sell, that it
              will sell for any amount, that your score will improve, that a
              buyer or lender will accept anything it produces, or that following
              its action plan will change the result. It does not find buyers, it
              does not broker transactions, and it does not represent you in one.
            </p>

            <h2>9. Confidentiality is your decision to make</h2>
            <p>
              The product lets you share documents at staged disclosure levels
              with passcodes, expiry dates and an access log. Those are controls,
              not guarantees. Once a document has been opened by someone else, it
              can be copied, and Handover cannot retrieve it. Decide what to
              disclose, and to whom, with your attorney and your broker — and
              have an NDA in place before you disclose anything you would not
              want a competitor to read.
            </p>

            <h2>10. Get your own advisors</h2>
            <p>
              Handover is designed to make the conversation with your CPA, your
              attorney and your deal advisor shorter and better informed. It is
              not designed to replace any of them, and it will tell you so
              wherever a figure is one they should check. Before you act on
              anything in this product — before you set an asking price, sign a
              letter of intent, restructure anything, or make a tax decision —
              take it to a qualified professional who is accountable to you.
            </p>

            <h2>11. If something here conflicts with something else</h2>
            <p>
              This disclaimer applies to the whole of Handover: this website, the
              free scorecard, the application, and every document the product
              generates. Where this page and any other page conflict on the
              question of what Handover is or is not, this page controls. It sits
              alongside the{' '}
              <Link href="/legal/terms">Terms of Service</Link> and the{' '}
              <Link href="/legal/privacy">Privacy Notice</Link>.
            </p>
          </Prose>
        </CardBody>
      </Card>
    </Section>
  );
}

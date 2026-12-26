/**
 * @file The five public services shown on the Services pages.
 *
 * What it does: lists every service record, validates them with the content
 * schema when the module loads, and exports the list, the slugs, a lookup, a
 * URL helper and a slug type guard.
 *
 * Why it exists: one checked source of service content, also used by the
 * inquiry form's service choices and the notification email.
 */
import { z } from "@/lib/zod";
import { assertUniqueSlugs, serviceSchema, type Service } from "./schema";

/*
 * The five public services. `title` and `summary` are verbatim from the AIDIS Company Profile.
 * The remaining fields (question, explanation, problems, provides, example, inputs, output,
 * exclusions) are DRAFT copy derived from those descriptions and need founder approval before
 * launch (roadmap §5.2 copy owner). They describe the work, never clients, metrics or results.
 */

/** The service slugs, in display order; each becomes /services/<slug>. */
export const serviceSlugs = ["ai", "software", "web", "analytics", "automation"] as const;
export type ServiceSlug = (typeof serviceSlugs)[number];

// Raw records; `satisfies` below makes TypeScript check each one against the schema input type.
const records = [
  {
    slug: "ai",
    title: "AI Development",
    shortName: "an AI project",
    openingQuestion:
      "Do your team or customers spend too long searching for answers or the right product?",
    summary:
      "We build AI assistants and recommendation systems that help people find answers in documents or discover relevant products.",
    explanation:
      "AI is useful when it works from your own information and shows where each answer comes from. We start with one task — answering staff questions from your documents, or suggesting products from what a customer chooses — test it on real examples, and keep a person in charge of anything it cannot answer reliably.",
    problems: [
      {
        title: "Answers buried in documents",
        text: "Staff search manuals, policies and old messages for the same answers again and again.",
      },
      {
        title: "Customers can't narrow it down",
        text: "Shoppers give up when a large catalogue has no simple way to find what suits them.",
      },
      {
        title: "Answers nobody can check",
        text: "An answer is only useful if your team can see which document it came from.",
      },
    ],
    provides: [
      {
        icon: "search",
        title: "Document assistant",
        text: "Answers questions from your manuals and policies and shows the document behind each answer.",
      },
      {
        icon: "target",
        title: "Product recommendations",
        text: "Suggests relevant products from what a customer chooses, with a plain reason for each one.",
      },
      {
        icon: "shield",
        title: "Clear limits",
        text: "Agreed rules for what the system answers alone and what goes to a person to check.",
      },
      {
        icon: "check",
        title: "Testing on your examples",
        text: "Checked against real questions or searches from your team before anyone relies on it.",
      },
    ],
    relatedProject: "scenthunt",
    example:
      "An assistant that answers staff questions from your manuals and policy documents and shows which document each answer came from, or a recommender that suggests relevant products from what a customer chooses.",
    inputs: [
      "A sample of the documents or product catalogue the system should use",
      "Real questions or searches people make today",
      "Examples of what a good answer or recommendation looks like",
    ],
    output:
      "A working assistant or recommendation feature tested against your sample questions, with notes on where its answers are reliable and where they need a person to check.",
    exclusions: [
      "Decisions taken without human review",
      "Using customer personal data without a clear permission and purpose",
    ],
    ctaLabel: "Discuss an AI project",
    ctaHref: "/contact?service=ai",
  },
  {
    slug: "software",
    title: "Custom Software Development",
    shortName: "an internal tool",
    openingQuestion:
      "Are orders, stock or approvals tracked across spreadsheets, chats and separate apps?",
    summary:
      "We design internal tools and connect existing systems so teams can manage orders, inventory and approvals in one place.",
    explanation:
      "When orders, stock and approvals live in spreadsheets, chats and separate apps, the same information is typed more than once and nobody is sure which copy is current. We build an internal tool around one workflow your team already runs and connect it to the systems you keep.",
    problems: [
      {
        title: "The same data typed twice",
        text: "Orders are copied from chats into spreadsheets, then into another system.",
      },
      {
        title: "No single current record",
        text: "Different people work from different versions of the same sheet.",
      },
      {
        title: "Approvals get lost",
        text: "Requests wait in message threads with no clear owner or status.",
      },
    ],
    provides: [
      {
        icon: "layers",
        title: "One place for the workflow",
        text: "Orders, inventory or approvals recorded and updated in one shared tool.",
      },
      {
        icon: "workflow",
        title: "Connections to your systems",
        text: "Data moves between the tool and the systems you already use instead of being retyped.",
      },
      {
        icon: "users",
        title: "Access for each role",
        text: "Each person sees and does what their part of the workflow needs.",
      },
      {
        icon: "shield",
        title: "Checks before mistakes spread",
        text: "Rules such as blocking a duplicate order or pausing an incomplete one, agreed with your team.",
      },
    ],
    relatedProject: "bookflow",
    example:
      "An internal tool where your team records orders, checks inventory and approves requests in one place, connected to the systems you already use.",
    inputs: [
      "A walkthrough of how the task is done today",
      "The spreadsheets or systems involved, as sample or anonymised data",
      "Who will use the tool and what each person needs to do",
    ],
    output:
      "A first release covering one workflow, with access for your team, the source files and operating instructions.",
    exclusions: [
      "Replacing every system at once — we start with one workflow",
      "Public customer accounts unless they are agreed in the scope",
    ],
    ctaLabel: "Discuss an internal tool",
    ctaHref: "/contact?service=software",
  },
  {
    slug: "web",
    title: "Web Development",
    shortName: "a website",
    openingQuestion: "Can your customers browse, order and get help easily from their phones?",
    summary:
      "We build responsive websites, online stores and customer portals that work across phones and computers.",
    explanation:
      "Many customers arrive on a phone. We build websites, online stores and customer portals that are quick and easy to use on any screen and let customers finish what they came to do — browse, order or check an order.",
    problems: [
      {
        title: "Hard to use on a phone",
        text: "Pages designed for computers make customers pinch, zoom and give up.",
      },
      {
        title: "Every update is a message",
        text: "Without an order status page, each question about an order reaches your team.",
      },
      {
        title: "Content that's hard to change",
        text: "Small text or product changes need a developer every time.",
      },
    ],
    provides: [
      {
        icon: "devices",
        title: "Responsive website or store",
        text: "Pages and checkout that work on phones, tablets and computers.",
      },
      {
        icon: "users",
        title: "Customer portal",
        text: "Customers check an order or their details without contacting your team.",
      },
      {
        icon: "file",
        title: "Content you can update",
        text: "Instructions for changing text, products and images yourself.",
      },
      {
        icon: "check",
        title: "Tested across devices",
        text: "Checked on phones and computers before it goes live.",
      },
    ],
    example:
      "A responsive online store or customer portal where customers can browse, place an order or check an order's status from any device.",
    inputs: [
      "Your brand assets and product or service information",
      "The pages and actions customers need",
      "Details of your current site or platform, if one is being replaced",
    ],
    output:
      "A responsive website tested on phones and computers, with the source files and instructions for updating content.",
    exclusions: [
      "Copywriting and photography unless agreed in the scope",
      "Hosting and third-party subscription fees",
    ],
    ctaLabel: "Discuss a website",
    ctaHref: "/contact?service=web",
  },
  {
    slug: "analytics",
    title: "Data Analytics",
    shortName: "a reporting dashboard",
    openingQuestion:
      "Do managers wait for someone to build a report before they can see how the business is doing?",
    summary:
      "We turn sales and operations data into dashboards that help managers track performance and investigate changes.",
    explanation:
      "A dashboard is only useful if managers trust the figures and can see what is behind them. We define each figure with your team, build the dashboard from your sales or operations data, and make it possible to open the orders behind any number.",
    problems: [
      {
        title: "Reports rebuilt by hand",
        text: "Someone copies the same exports into the same spreadsheet every week.",
      },
      {
        title: "Figures that don't agree",
        text: "Reports define sales or returns differently, so meetings start by checking which number is right.",
      },
      {
        title: "No way to see why",
        text: "A total drops and nobody can quickly see which city, channel or product caused it.",
      },
    ],
    provides: [
      {
        icon: "chart",
        title: "Dashboard for weekly questions",
        text: "The figures your managers ask about, by city, channel or product.",
      },
      {
        icon: "file",
        title: "A definition for every figure",
        text: "Written definitions agreed with your team, so everyone reads a number the same way.",
      },
      {
        icon: "search",
        title: "The orders behind a figure",
        text: "Filter down and export the records behind any number to check it.",
      },
      {
        icon: "database",
        title: "Refresh notes",
        text: "How and when the data is updated, and what to do if a source changes.",
      },
    ],
    relatedProject: "retail-analytics",
    example:
      "A dashboard that shows sales by city and sales channel and lets a manager compare delivered orders with returns, then export the orders behind any figure.",
    inputs: [
      "An export of the sales or operations data — a sample is enough to start",
      "The questions managers want answered each week",
      "Who should see which figures",
    ],
    output:
      "A dashboard in a tool such as Power BI or a web page, with a definition for every figure and notes on how the data is refreshed.",
    exclusions: [
      "Correcting source data beyond the checks agreed in the scope",
      "Live, real-time figures unless the data sources support them",
    ],
    ctaLabel: "Discuss a reporting dashboard",
    ctaHref: "/contact?service=analytics",
  },
  {
    slug: "automation",
    title: "Automation",
    shortName: "an automation",
    openingQuestion:
      "Does someone on your team spend hours matching orders to courier payments or preparing the same report?",
    summary:
      "We automate recurring reports and match orders to courier payments, flagging discrepancies for your team to review.",
    explanation:
      "Some work follows the same rules every time: match these records, list what doesn't match, send the same report. We turn those rules into a repeatable process that does the matching and leaves the exceptions for your team to check.",
    problems: [
      {
        title: "Hours spent matching records",
        text: "Orders and courier payments are compared line by line in spreadsheets.",
      },
      {
        title: "Discrepancies found late",
        text: "A short or missing payment is noticed weeks later, if at all.",
      },
      {
        title: "The same report every week",
        text: "A recurring report is rebuilt by hand from the same exports.",
      },
    ],
    provides: [
      {
        icon: "workflow",
        title: "Matching by your rules",
        text: "Each order compared with its payment record using the checks your team uses today.",
      },
      {
        icon: "warning",
        title: "Exceptions listed for review",
        text: "Short, over, missing or duplicate records, each with the reason it was flagged.",
      },
      {
        icon: "file",
        title: "Recurring reports",
        text: "The same report produced from the same exports, without rebuilding it.",
      },
      {
        icon: "clock",
        title: "Instructions for running it",
        text: "Written steps so your team can run the process and know what each result means.",
      },
    ],
    example:
      "Compare each delivered cash-on-delivery order with the courier's payment record and list every order where the amount differs or no payment is found, ready for your team to check.",
    inputs: [
      "A sample order export and the matching courier payment report",
      "The rules your team uses today to check them",
      "Where the results should go — a spreadsheet, an email or a dashboard",
    ],
    output:
      "A repeatable process that produces the review list, tested against your sample files, with instructions for running it.",
    exclusions: [
      "Contacting couriers or customers on your behalf",
      "Treating a missing payment as a confirmed loss — exceptions go to your team to verify",
    ],
    ctaLabel: "Discuss my order workflow",
    ctaHref: "/contact?service=automation",
    demo: "order-review",
  },
] satisfies Array<z.input<typeof serviceSchema> & { slug: ServiceSlug }>;

// Validate every record at load time; re-attach `slug` so it keeps the narrower ServiceSlug type.
export const services: readonly (Service & { slug: ServiceSlug })[] = records.map((r) => ({
  ...serviceSchema.parse(r),
  slug: r.slug,
}));
assertUniqueSlugs(services, "service");

/**
 * Builds a service's page URL.
 *
 * Input: `slug`. Output: e.g. "/services/ai".
 * Why: keeps the route shape in one place.
 */
export const serviceHref = (slug: ServiceSlug) => `/services/${slug}`;

/**
 * Finds a service by slug.
 *
 * Input: `slug`, any string (e.g. from the URL).
 * Output: the service, or undefined if there is none.
 * Why: the /services/[slug] page uses it to render a service or show "not found".
 */
export function getService(slug: string) {
  return services.find((s) => s.slug === slug);
}

/**
 * Type guard for service slugs.
 *
 * Input: `value`, any string. Output: true if it is one of serviceSlugs.
 * Why: lets other content (projects) and URL values be checked against real services.
 */
export function isServiceSlug(value: string): value is ServiceSlug {
  return (serviceSlugs as readonly string[]).includes(value);
}

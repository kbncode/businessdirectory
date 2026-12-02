// One-off seed for the home page "Our Activities" section (content from
// docs/home-v2.png). Safe to re-run: it only inserts when the table is empty.
// Run with: npx ts-node --project prisma/tsconfig.seed.json prisma/seed-activities.ts

import { PrismaClient, type ActivityType } from "@prisma/client";

const prisma = new PrismaClient();

const ACTIVITIES: {
  type: ActivityType;
  title: string;
  description: string;
  metaLine: string;
  metaIcon: string;
}[] = [
  {
    type: "BUSINESS",
    title: "Weekly Networking Meetings",
    description: "Structured sessions featuring elevator pitches, business asks, and referral sharing.",
    metaLine: "2 hours of focused networking every week",
    metaIcon: "clock",
  },
  {
    type: "BUSINESS",
    title: "Business Workshops",
    description: "Monthly sessions on sales, marketing, finance, and business growth strategies.",
    metaLine: "Led by industry experts and successful members",
    metaIcon: "user",
  },
  {
    type: "SOCIAL",
    title: "Family Get-togethers",
    description: "Quarterly events bringing families together for stronger community bonds.",
    metaLine: "Building relationships beyond business",
    metaIcon: "heart",
  },
  {
    type: "SOCIAL",
    title: "Annual Conference",
    description: "Flagship event with keynote speakers, awards, and inter-chapter networking.",
    metaLine: "Celebrating member achievements and milestones",
    metaIcon: "trophy",
  },
];

async function main() {
  const existing = await prisma.activity.count();
  if (existing > 0) {
    console.log(`activities already has ${existing} row(s); nothing inserted.`);
    return;
  }

  const order: Record<ActivityType, number> = { BUSINESS: 0, SOCIAL: 0 };
  for (const activity of ACTIVITIES) {
    await prisma.activity.create({ data: { ...activity, sortOrder: order[activity.type]++ } });
  }
  console.log(`Inserted ${ACTIVITIES.length} activities.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

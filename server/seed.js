// Seeds MongoDB.   npm run seed          -> adds/updates the 3 original One8 events (safe: keeps bookings & users)
//                  npm run seed:demo     -> same + 9 extra generic demo events (to try pagination/sorting)
//                  npm run seed:reset    -> DELETES all events and bookings first, then seeds
//
// If ADMIN_EMAIL and ADMIN_PASSWORD are set in server/.env, an admin account is created (only if missing).
//
// NOTE: dates are generated relative to "today", so the demo events are always upcoming.
// Venue, price and ticket numbers below are SAMPLE values - edit them from the Admin dashboard.
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Event = require("./models/Event");
const Booking = require("./models/Booking");
const User = require("./models/User");

const args = process.argv.slice(2);
const RESET = args.includes("--reset");
const DEMO = args.includes("--demo");

const inDays = (days, hour = 19) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
};

const events = [
  {
    title: "Music Concert",
    description:
      "Experience live music, energy, and unforgettable performances. Book your seat for an exciting night of entertainment.",
    category: "Music",
    city: "Delhi",
    venue: "Main Arena",
    date: inDays(30, 19),
    price: 2499,
    totalTickets: 500,
    image:
      "https://images.t2online.in/cdn-cgi/image/width=1200,quality=70/https://apis.t2online.in/getImageStream/5335/1775296745862.jpg",
    detailImage:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRGjiQFBzTYu5TGOqBShIK2UNwUEFJwjLtKYcyMm_xKoRRgzUEBdr68zIvm&s=10",
    imageWidth: 400,
    imageHeight: 400,
    details:
      "**Karan Aujla (born Jaskaran Singh Aujla)** is a premier Indian singer, rapper, and songwriter known for his massive impact on the global Punjabi music industry. Rising from humble beginnings in Punjab to international stardom in Canada, he is celebrated for his signature fusion of traditional Punjabi folk and modern hip-hop.Early Life & BackgroundBorn on **January 18, 1997, in Ludhiana, Punjab,** Aujla experienced a tragic childhood, losing both of his parents before the age of 10. This early adversity shaped his resilience and the emotive, storytelling nature of his lyrics.\n" +
      'He wrote his first song as a teenager before eventually immigrating to Canada.Career BreakthroughSongwriter First: Aujla began his career writing lyrics for other artists like Jassi Gill.Solo Success: He made his debut as a lead artist in 2016 with "Property of Punjab".Global Reach: His discography includes massive hits like "Don\'t Look", "Softly", and "Mexico", which have billions of views globally',
  },
  {
    title: "One 8 shoes shopping",
    description:
      "Explore the latest One8 footwear collection and exclusive offers. Shop premium styles inspired by Virat Kohli's brand.",
    category: "Shopping",
    city: "Delhi",
    venue: "One8 Pop-up Store",
    date: inDays(14, 11),
    price: 0,
    totalTickets: 200,
    image:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRTbmeGHq1rczA6qkJS0VDJvnps7eWYTOjHbA&s",
    heading: "One8 shopping Details",
    detailImage:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR9b2eYuJ2yuX1Z9RnlVnyApgk7LPu1DOm5HksRACtIMD75ARfCpf1simuo&s=10",
    imageWidth: 400,
    imageHeight: 400,
    details:
      "One8 is a premium, high-performance sportswear and lifestyle brand co-founded by cricketer Virat Kohli. Originally an athleisure line, the brand is owned and operated by Agilitas Sports. It offers engineered athletic footwear, apparel, and cricket gear designed for both professional athletes and everyday fitness enthusiasts.\n" +
      '🌟 Key Brand OverviewFounders & Ownership: Co-founded by **Virat Kohli** and backed by Agilitas Sports (founded by ex-Puma India MD Abhishek Ganguly). Kohli has also personally invested ₹40 crore into the parent company Agilitas.Philosophy: Rooted in the "Never Done" mentality, aiming to build a globally competitive sports brand engineered in India for the world.Recent Milestone: The brand\'s largest global premiere and product drop took place in New Delhi, where over 1.5 lakh pairs of shoes were pre-booked within 24 hours of launch.\n' +
      "Virat has played a significant role to upgrade these product in global market.",
    link: {
      summary: "Click below for details",
      text: "Visit One8 Official Website",
      url: "https://share.google/Hn20ezMsXRaXnq2T3",
    },
  },
  {
    title: "IPL championship tournaments (Meet Virat Kohli)",
    description:
      "Witness thrilling cricket action and championship excitement. Get a chance to experience the world of Virat Kohli up close.",
    category: "Sports",
    city: "Delhi",
    venue: "City Cricket Ground",
    date: inDays(45, 15),
    price: 1499,
    totalTickets: 300,
    image:
      "https://images.news18.com/ibnlive/uploads/2025/05/virat-kohli-test-cricket-retirement-bcci-2025-05-88654a7a77a72fb34ee01b3287e767d4-16x9.jpg?impolicy=website&width=400&height=225",
    detailImage:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRCDGuDXT0GmCPPNu0l_4ly0kvwasb4R3wPM8Gu5hNATxHSXRn0x80rJ-o&s=10",
    imageWidth: 400,
    imageHeight: 600,
    details:
      "Virat Kohli (born November 5, 1988, in Delhi) is an Indian international cricketer and widely regarded as one of the greatest batsmen in the history of the sport. Known for his exceptional consistency, fitness, and aggressive captaincy, he holds the record for the most centuries in One Day International (ODI) matches.Personal ProfileBorn: November 5, 1988 (Delhi, India)Role: Right-handed top-order batterInternational Debut: 2008 (vs. Sri Lanka)International Captaincy: Former captain across all three formats (Test, ODI, and T20I), leading India to numerous historic victories, including a first-ever Test series win in Australia.\n" +
      "Indian Premier League (IPL)Team: Royal Challengers Bengaluru (RCB). He is the only player in IPL history to stay with a single franchise for their entire career.Leading Run-Scorer: The highest run-scorer in the history of the IPL.Single-Season Record: Scored a staggering 973 runs with 4 centuries in 2016.",
  },
];


// Generic demo events (no real people/brands) - only added with --demo
const IMG = (seed) => `https://picsum.photos/seed/${seed}/800/450`;
const demoEvents = [
  ["Sunset Indie Night", "Music", "Mumbai", "Harbour Stage", 25, 799, 150, "An open-air evening of indie bands and acoustic sets by the sea."],
  ["Electronic Beats Festival", "Music", "Bengaluru", "Warehouse 9", 40, 1899, 400, "A full night of electronic music, light shows and guest DJs."],
  ["Classical Evenings", "Music", "Kolkata", "Town Hall", 18, 499, 120, "An intimate evening of classical instrumental performances."],
  ["City Football Fan Fest", "Sports", "Pune", "Riverside Ground", 21, 349, 250, "Live match screening, fan zone and meet-the-players session."],
  ["Marathon Expo & Run", "Sports", "Hyderabad", "Lakeside Park", 60, 999, 800, "A 10 km community run with a health and fitness expo."],
  ["Badminton Open Doubles", "Sports", "Delhi", "Indoor Sports Complex", 35, 299, 100, "Amateur doubles tournament with live commentary."],
  ["Winter Sneaker Sale", "Shopping", "Delhi", "Central Mall Atrium", 10, 0, 500, "Free entry pre-sale of winter footwear and apparel collections."],
  ["Handmade Makers Market", "Shopping", "Jaipur", "Heritage Courtyard", 28, 99, 300, "Local artisans, handmade goods and street food stalls."],
  ["Tech & Gadget Bazaar", "Shopping", "Chennai", "Expo Centre", 50, 149, 350, "Gadgets, accessories and exclusive launch-day offers."],
].map(([title, category, city, venue, days, price, totalTickets, description], i) => ({
  title, category, city, venue, description, price, totalTickets, date: inDays(days, 18), image: IMG(`one8-demo-${i}`),
}));


const seedAdmin = async () => {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.log("Admin: skipped (set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env to create one)");
    return;
  }
  if (ADMIN_PASSWORD.length < 8) throw new Error("ADMIN_PASSWORD must be at least 8 characters");
  const existing = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
  if (existing) {
    console.log(`Admin: ${existing.email} already exists (role: ${existing.role}) - not changed`);
    return;
  }
  await User.create({ name: ADMIN_NAME || "One8 Admin", email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: "admin" });
  console.log(`Admin: created ${ADMIN_EMAIL}`);
};

(async () => {
  try {
    await connectDB();
    if (RESET) {
      await Booking.deleteMany();
      await Event.deleteMany();
      console.log("Reset: all events and bookings deleted");
    }

    let created = 0;
    let migrated = 0;
    for (const data of [...events, ...(DEMO ? demoEvents : [])]) {
      const existing = await Event.findOne({ title: data.title });
      if (!existing) {
        await Event.create({ ...data, availableTickets: data.totalTickets });
        created++;
      } else if (!existing.date || !existing.totalTickets) {
        // Event from the OLD version of the project (no date/price/tickets yet): fill in only the new fields
        const { date, venue, price, totalTickets } = data;
        await Event.updateOne({ _id: existing._id }, { $set: { date, venue, price, totalTickets, availableTickets: totalTickets } });
        migrated++;
      }
    }
    console.log(`Events: ${created} created, ${migrated} upgraded from the old format`);
    await seedAdmin();
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();

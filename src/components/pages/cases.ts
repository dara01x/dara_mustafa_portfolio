// What the page of a project tells beyond data/projects.ts: a few facts, why it was needed, how it was solved, what came
// of it, and its further screens. A project that is not listed here still works: it shows its longer description.
interface Case {
  /** Few and short: they stand side by side in one line. */
  facts: [string, string][];
  need: string;
  solution: string;
  result: string;
  /** Picture in public/projects, title, text, and how the feature in the project's list begins that is told with it. */
  screens?: [string, string, string, string?][];
}
export const cases: Record<string, Case> = {
  "hivi-hospital-management": {
    facts: [["Field", "Healthcare"], ["Used by", "Five roles, admin to pharmacist"], ["Works on", "Web browser"], ["Languages", "English, Arabic"]],
    need: "Patients with rare diseases follow long treatment plans. Their doses, visits and the stock of medicine have to be tracked together.",
    solution: "One system with its own protocol for each disease, from Gaucher and Pompe to Fabry and MPS, and a role for everyone who works with the patient.",
    result: "Doctors are told about visits up to three days ahead, the stock warns before it runs out, and every action is on record.",
    screens: [
      ["hivi-part-disease", "Rare diseases", "Each disease has its own patients, doses and history of visits.", "Specialized rare disease"],
      ["hivi-part-inventory", "Inventory", "Medicine and supplies, with warnings for low stock and expiry dates.", "Inventory management"],
      ["hivi-part-logs", "Audit logs", "Who did what, and when, across the whole system.", "Complete audit logs"],
    ],
  },
  "kurdray-xray-detection": {
    facts: [["Field", "Medical AI"], ["Used by", "Medical professionals, researchers"], ["Works on", "Web browser"], ["Finds", "14 chest conditions"]],
    need: "One chest X-ray can show many conditions, and a bare yes or no does not tell a doctor how sure the answer is.",
    solution: "Two DenseNet-121 models read every image. Their answers are combined, with a threshold tuned for each of the 14 conditions.",
    result: "Together the models reach an AUC of about 0.87, better than either of them alone, and every probability can be looked up.",
    screens: [
      ["kurdray-details", "Every condition in detail", "The probability from both models, next to the threshold that decides.", "Per-model probability"],
      ["kurdray-analyze", "One image to start", "An X-ray is dropped in as PNG, JPG or DCM.", "Support for multiple image"],
    ],
  },
  "k-engineer-career-platform": {
    facts: [["Field", "Careers"], ["Used by", "Engineers and employers"], ["Works on", "Computer and phone"], ["Access", "By role"]],
    need: "Engineers need a CV that gets through automatic filters, and employers need to find them.",
    solution: "One platform writes the CV from the engineer’s profile, scores an uploaded one, and brings both sides together in a live job market.",
    result: "Engineers learn what to improve and follow their applications, while recruiters run their postings from the same place.",
    screens: [["k-engineer-tools", "Tools for engineers", "CV generator, cover letters and a quality score, all in one place.", "ATS-optimized resume"]],
  },
  "gulsher-group-platform": {
    facts: [["Field", "Business group"], ["Used by", "Visitors and employees"], ["Works on", "Computer and phone"], ["Access", "By role and department"]],
    need: "Staff records, leave and payments ran across disconnected spreadsheets and manual processes.",
    solution: "One platform for both sides: the website that visitors see, and behind it staff records, leave requests and payment tracking.",
    result: "Everything can be checked in one place, and each department sees only what it needs.",
    screens: [
      ["gulsher-about", "The company", "Who the group is and how far it has grown, told in numbers."],
      ["gulsher-industries", "The sectors", "Every sector of the group is presented on the same website.", "Public corporate website"],
    ],
  },
  "fastaqar-portal-v2": {
    facts: [["Field", "Real estate"], ["Used by", "Visitors and real estate teams"], ["Works on", "Web browser"], ["Access", "Admin, editor and viewer"]],
    need: "Buyers want to see where a property is, and the office has to keep properties and whole projects up to date.",
    solution: "Visitors browse on a map with filters. Behind it, the office draws boundaries, manages projects in phases and uploads pictures.",
    result: "Pictures get a watermark on their own, old ones are cleaned up, and new property types need no developer.",
    screens: [["fastaqar-property", "Each property", "Price, place, type and ownership, with fields that the office defines itself.", "Dynamic app variables"]],
  },
  "face-recognition-attendance-system": {
    facts: [["Field", "Attendance"], ["Made for", "Schools and companies"], ["Works on", "Web browser"], ["Recognises", "Faces, in real time"]],
    need: "Taking attendance by hand costs time, every day and for every group.",
    solution: "A camera recognises each face as people arrive and writes down their attendance.",
    result: "The records are there without a list being passed around, and reports are made in the admin dashboard.",
  },
  "invonest-invoice-generator": {
    facts: [["Field", "Business tools"], ["Used by", "Businesses"], ["Works on", "Computer and phone"], ["Languages", "English, Arabic, Kurdish"]],
    need: "Invoices in Arabic and Kurdish run from right to left, and many businesses work in more than one language.",
    solution: "A free invoice maker with a live preview. It turns the whole layout around with the language and takes the company’s own logo and colours.",
    result: "A finished invoice is one click away as a PDF, in any of the three languages.",
    screens: [
      ["invonest-maker", "The invoice maker", "Logo, colours, discount and currency are set while the invoice takes shape.", "Custom branding"],
      ["invonest-languages", "Three languages", "English, Arabic and Kurdish, each written in its own direction.", "Full RTL/LTR"],
    ],
  },
  "wan-hotel": {
    facts: [["Field", "Hospitality"], ["Used by", "Front desk staff"], ["Works on", "Computer and phone"], ["Languages", "English, Arabic"]],
    need: "Guests stay longer, leave early, pay in parts or get money back, sometimes in two currencies. The desk must always know what was paid, and when.",
    solution: "Every stay runs through one desk. An extension, a part-payment or a refund adds a new line to the stay. Nothing that was written before is changed.",
    result: "The history of a stay can always be read back, from the deposit to the printed statement, and dinars and dollars never mix.",
    screens: [
      ["wan-hotel-1", "Who is in the house", "The list of stays, filtered by status, room type and date.", "In-house list"],
      ["wan-hotel-2", "Check-in", "Guest, room, deposit and booking source in one form.", "Check-in with guest"],
      ["wan-hotel-3", "Check-out", "The last payment is taken here, in one currency or in both."],
    ],
  },
  "wan-hotel-inventory": {
    facts: [["Field", "Hospitality"], ["Used by", "Four departments"], ["Works on", "Computer and phone"], ["Languages", "English, Arabic"]],
    need: "Housekeeping, laundry, the mini bar and the restaurant all take from the hotel’s stock, and it has to stay clear who took what.",
    solution: "The four departments share one list. Whatever comes in, is taken or is counted is saved with the number before and after, and who was involved.",
    result: "Every item can be followed back to the day it was added, and a mistake is undone with a reason instead of being deleted.",
    screens: [
      ["wan-inventory-2", "Taking items", "Several items at once, with the name of who took them.", "Take several items"],
      ["wan-inventory-1", "A new item", "Its section, how it is counted, and when to warn that it runs low.", "Warnings for items"],
    ],
  },
  "wan-hotel-guide": {
    facts: [["Field", "Hospitality"], ["Used by", "Hotel guests"], ["Works on", "Phone and computer"], ["Languages", "Arabic, Kurdish, English, Turkish"]],
    need: "Guests who are new in the city ask the same things: what to see, where to eat, and how to get a taxi.",
    solution: "A QR code in the hotel opens a guide on their own phone, with places, food and ready-made itineraries.",
    result: "There is nothing to download, and airport pick-up, room service and laundry are a tap away.",
    screens: [["wan-guide-1", "The hotel’s services", "Everything the hotel offers, with the reception one tap away.", "Hotel services"]],
  },
  "wan-lounge": {
    facts: [["Field", "Food and drinks"], ["Used by", "Guests and the lounge’s team"], ["Works on", "Phone and computer"], ["Languages", "English, Arabic, Badini Kurdish"]],
    need: "A lounge with food, sweets, drinks and shisha needs a menu that every guest can read and that the team can change itself.",
    solution: "Guests open the menu on their phone, in their language, with pictures and prices. The team edits it on its own admin side.",
    result: "Dishes, pictures and prices change without a developer, and reviews and guest occasions help the team to stay in touch.",
    screens: [
      ["wan-lounge-1", "The first look", "The chef’s specials greet the guest, with their prices."],
      ["wan-lounge-2", "The menu", "Clear categories, each with its own picture.", "Food, sweets"],
      ["wan-lounge-3", "The admin side", "Dishes, categories, customers and reviews in one place.", "Admin side"],
    ],
  },
  "ais-cafeteria": {
    facts: [["Field", "Education"], ["Used by", "Cafeteria staff and the office"], ["Works on", "Phone and computer"], ["Languages", "English, Arabic"]],
    need: "Around 150 students pass each line in a 20-minute break, and a card can be borrowed.",
    solution: "The phone scans the meal card and answers with one full-screen colour and the student’s photo.",
    result: "The employee decides at a glance, and scanning goes on without internet and syncs later by itself.",
    screens: [["ais-1", "The scanner", "It runs in the phone’s browser. A student without a card is found by name.", "Card scanner"]],
  },
  "business-lounge-cafe": {
    facts: [["Field", "Food and drinks"], ["Used by", "Guests of the cafe"], ["Works on", "Phone and computer"], ["Categories", "14 kinds of drinks, and more"]],
    need: "The cafe has a long menu, and nobody wants to scroll through all of it for one coffee.",
    solution: "The website finds a drink while the guest is still typing, and every category has its own picture.",
    result: "Written in plain HTML, CSS and JavaScript, it loads quickly on any phone.",
  },
  "vonex-housekeeping": {
    facts: [["Field", "Hospitality"], ["Used by", "Supervisors and housekeepers"], ["Works on", "Computer and phone"], ["Languages", "English, Arabic"]],
    need: "Supervisors must know which rooms are really ready, and housekeepers which room comes next.",
    solution: "Rooms are handed out by floor, priority and person on one live board, and staff work through them on their phones.",
    result: "A room only counts as clean after an inspection. If something is missing, it goes straight back to the person who cleaned it.",
    screens: [
      ["housekeeping-1", "The task board", "Every room moves from dirty to clean, with its floor and priority.", "Task board"],
      ["housekeeping-2", "The staff", "Who works on which floor, and what they have to do now.", "Staff list"],
    ],
  },
  "shaheen-oil": {
    facts: [["Field", "Fuel station"], ["Used for", "Daily accounts"], ["Works on", "Computer and phone"], ["Languages", "English, Arabic"]],
    need: "A station’s figures arrive the day after, and cash, bank transfers and credit have to match the litres that were sold.",
    solution: "The calendar shows which days are entered and where money is missing. For each attendant, what came in is set against what was due.",
    result: "A shortfall stays visible until it is paid back, and one report closes the month, with an Excel download.",
    screens: [
      ["shaheen-oil-1", "The day", "Litres times price for every fuel, checked against what the attendants were due.", "Fuel check"],
      ["shaheen-oil-2", "The debts", "What attendants and companies still owe, each marked as paid on its own.", "Debts of attendants"],
    ],
  },
  "shaheen-carwash": {
    facts: [["Field", "Car wash and market"], ["Used by", "Four staff roles and the owner"], ["Works on", "Desktop app and web"], ["Languages", "English, Arabic"]],
    need: "A car wash and a market share one business, and the till cannot stop when the internet does.",
    solution: "One system handles both. Every sale is saved on the device first and synced afterwards.",
    result: "Shifts and handovers keep the cash drawer clear, and the owner reads sales, costs and profit in one report.",
    screens: [
      ["shaheen-carwash-3", "The till", "Sales by touch or barcode, paid in cash or by FIB, with a printed receipt.", "Touch and barcode sales"],
      ["shaheen-carwash-1", "The reports", "Market and car wash side by side, with costs, profit and margin.", "Reports for sales"],
      ["shaheen-carwash-2", "The products", "Cost, price, stock and expiry date, with a warning when stock is low.", "Products with cost"],
    ],
  },
  "deutschland-boutique": {
    facts: [["Field", "Fashion"], ["Used by", "Cashier, shop staff and owner"], ["Works on", "Till, iPad and computer"], ["Languages", "Kurdish, Arabic, English"]],
    need: "The till, the staff on the shop floor and the owner need the same numbers at the same time.",
    solution: "All of them work on one live shop. Staff scan an item on an iPad, and the cashier sells it.",
    result: "Stock and reports follow at once, and the till keeps selling when the internet is down.",
    screens: [["boutique-1", "In Kurdish too", "The whole layout turns around for Kurdish.", "Kurdish, Arabic"]],
  },
  "amb-barber-shop": {
    facts: [["Field", "Barber shop"], ["Used by", "Customers and barbers"], ["Works on", "Phone and computer"], ["Languages", "Badini Kurdish"]],
    need: "Bookings used to be made in chat messages.",
    solution: "A customer picks the barber, the day and one of the times that are still free. A name and a WhatsApp number finish the booking.",
    result: "The barbers have their own side, with today’s customers, new requests and their schedule.",
    screens: [
      ["amb-1", "The booking", "Four short steps, and the choices stay in view.", "Four steps"],
      ["amb-4", "The barber’s side", "Today, new requests and the schedule on one dashboard.", "Barber dashboard"],
      ["amb-2", "The services", "What the shop offers, with the booking always one tap away.", "Pages for services"],
    ],
  },
  "gulsher-hr": {
    facts: [["Field", "Human resources"], ["Used by", "HR and supervisors"], ["Works on", "Computer and phone"], ["Covers", "4 sectors, 11 branches"]],
    need: "Contracts, leave and attendance of eleven branches all depend on the same employees.",
    solution: "Every employee has one record that everything else reads from. Attendance comes straight from the fingerprint devices.",
    result: "The leave balance is worked out instead of typed, and every earlier version of a contract is kept.",
    screens: [
      ["gulsher-hr-3", "Attendance", "Records come in from the devices and are checked before they are saved.", "Attendance from"],
      ["gulsher-hr-2", "Recruitment", "Job openings and applications, up to the new employee.", "Recruitment"],
      ["gulsher-hr-1", "Employees", "The register of all branches, with contract, hours and days off.", "Employee register"],
    ],
  },
  "gulsher-legal": {
    facts: [["Field", "Legal"], ["Used by", "The group’s lawyer"], ["Works on", "Computer and phone"], ["Languages", "English, Arabic"]],
    need: "Contracts repeat the same clauses, and a change in one of them has to reach all the others.",
    solution: "The lawyer writes a template once, and every contract after that is a matter of filling in the blanks. Standard clauses live in a library.",
    result: "One edit reaches every template, and every earlier version is kept and can be compared word by word.",
    screens: [
      ["gulsher-legal-1", "The templates", "Written by the lawyer, without a developer, next to the clause library.", "Templates the lawyer"],
      ["gulsher-legal-2", "The parties", "Companies and people are entered once and used in every document.", "Companies and people"],
    ],
  },
  "gulsher-supply-chain": {
    facts: [["Field", "Purchasing"], ["Used by", "Branches and their managers"], ["Works on", "Computer and phone"], ["Languages", "English, Arabic"]],
    need: "Every branch buys its own items, so it was hard to see who sells them, and for how much.",
    solution: "One directory for the whole group: branch, category, item. Each supplier is kept once, with a price for every item.",
    result: "The cheapest price comes first, and anything bought above its listed price is flagged for the manager.",
    screens: [
      ["gulsher-supply-1", "The branches", "Each branch has its own categories and items.", "Branches, each"],
      ["gulsher-supply-2", "The suppliers", "Kept once for the whole group, searchable, with what they supply.", "Suppliers kept once"],
    ],
  },
  "nawafith-alemaar": {
    facts: [["Field", "Smart meters"], ["Used by", "Field teams, office, control room"], ["Works on", "Phone and computer"], ["Languages", "Arabic, English"]],
    need: "Installing smart meters involves field teams, an office and a control room, and all of them need the same picture.",
    solution: "Every meter goes through the same steps: planned, installed, reviewed, registered and watched. The field form works without internet.",
    result: "One map shows which meters are communicating and which need a repair.",
    screens: [["meter-1", "The map", "All meters, coloured by their status, over streets or satellite pictures.", "Map of all meters"]],
  },
  vonex: {
    facts: [["Field", "Creative agency"], ["Made for", "Clients of the agency"], ["Works on", "Computer and phone"], ["Shows", "Agency, labs and studio"]],
    need: "Vonex is an agency, a software lab and a studio, and one website has to show all three.",
    solution: "A moving 3D scene opens the site. Each of the three areas has its own place, and every project its own case study.",
    result: "The pages stay fast, because each one loads only what it needs.",
  },
  "vonex-agency-crm": {
    facts: [["Field", "Agency management"], ["Used by", "The agency’s team"], ["Works on", "Computer and phone"], ["Covers", "Clients, money and reports"]],
    need: "An agency has to know every month what it has earned, what it has spent and what it is still owed.",
    solution: "Each client has a monthly fee, services and invoices, and every expense says who it was for.",
    result: "The month is clear on one page, and the report for a client is written in the same place and printed as a finished PDF.",
    screens: [
      ["vonex-crm-1", "The invoices", "Total, paid and open amounts, filtered by client, status and month.", "Invoices with"],
      ["vonex-crm-2", "The client’s report", "Followers, reach and engagement, for each platform.", "Analytics from"],
    ],
  },
  "vonex-sales": {
    facts: [["Field", "Sales"], ["Used by", "The agency’s sales team"], ["Works on", "Computer and phone"], ["Languages", "English, Arabic"]],
    need: "An offer is easily lost when nobody calls again.",
    solution: "The day opens with the calls that are due: overdue first, then today, then the next seven days.",
    result: "Each offer moves across a board from first contact to accepted, and its quotation prints with its own number.",
    screens: [
      ["vonex-sales-1", "The calendar", "Every open offer stands on the day of its next call.", "Calendar with"],
      ["vonex-sales-2", "The products", "Each with its offers, and how far they have come.", "Products, each"],
    ],
  },
  "vonex-flow": {
    facts: [["Field", "Team planning"], ["Used by", "Creative teams"], ["Works on", "Computer and phone"], ["Access", "By role"]],
    need: "A creative team works on many clients and deadlines at once, and work must be approved before it goes out.",
    solution: "Tasks move from to do to done through a review, and only the right people can approve them.",
    result: "The monthly report shows what was finished, what was sent back and how the team is doing.",
  },
  "ai-course": {
    facts: [["Field", "Education"], ["Used by", "Students, University of Duhok"], ["Runs with", "Python"], ["Contains", "39 examples in 4 chapters"]],
    need: "A decision boundary is hard to imagine from a formula alone.",
    solution: "Every lesson comes with a small program that draws what it explains, from the first dataset to clustering.",
    result: "Students see what a model does, and each of the 39 examples runs on its own.",
    screens: [["ai-course-1", "When a model fits too much", "Curves of different degrees, next to the function they try to follow.", "Curves of different"]],
  },
  azeen: {
    facts: [["Field", "Real estate"], ["Used by", "The company’s agents"], ["Works on", "Computer and phone"], ["Texts in", "Several languages"]],
    need: "Agents think in places, not in lists: they need to find a property where it stands.",
    solution: "Properties and projects lie on a map, with areas drawn by hand and kept with their units and clients.",
    result: "The office changes property types and features itself, and pictures are made smaller before they are uploaded.",
    screens: [["azeen-1", "Drawing an area", "A few points on the map, and the boundary closes by itself.", "Areas drawn"]],
  },
  dealerflow: {
    facts: [["Field", "Car sales"], ["Used by", "Car dealers"], ["Works on", "Computer and phone"], ["Languages", "Kurdish, Arabic, English"]],
    need: "A car dealer has to keep cars, customers and contracts together, in cash and in instalments.",
    solution: "Every dealer gets a separate space. A sale turns into a contract with buyer, car, amount and payment.",
    result: "The dashboard shows how the month is going, and the owner of the platform manages all dealers and their subscriptions.",
    screens: [
      ["dealerflow-1", "The cars", "Plate, mileage, price and status of every car.", "Cars with plate"],
      ["dealerflow-2", "The contracts", "Buyer, car, amount and payment, whether in cash or instalments.", "Contracts for cash"],
    ],
  },
};

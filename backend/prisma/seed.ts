import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

type EventSeedTuple = readonly [
  name: string,
  venue: string,
  address: string,
  city: string,
  organizer: string,
  priceInr: number,
  totalSeats: number,
  imageUrl: string,
  isFeatured: boolean,
  description: string,
];

interface SeedEventRecord {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  address: string;
  city: string;
  category: string;
  organizer: string;
  imageUrl: string;
  isFeatured: boolean;
  isPublished: boolean;
  isDemo: boolean;
  eventDate: Date;
  priceCents: number;
  totalSeats: number;
  seatsAvailable: number;
}

const CATEGORY_CATALOG: ReadonlyArray<{
  slug: string;
  name: string;
  prefix: string;
  sortOrder: number;
  items: readonly EventSeedTuple[];
}> = [
  {
    slug: 'concert',
    name: 'Music & Concerts',
    prefix: 'CON',
    sortOrder: 1,
    items: [
      ['Indie Rock Night Live', 'JLN Stadium', 'Pragati Vihar, New Delhi', 'Delhi', 'Soundwave Touring', 1499, 600, '/images/event-rock.jpg', true, 'Multi-band alternative and indie rock stadium concert with live light production.'],
      ['Sufi Acoustic Evening', 'Kamani Auditorium', 'Copernicus Marg, Mandi House', 'Delhi', 'Ruhaniyat Collective', 999, 320, '/images/event-sufi.jpg', true, 'Intimate qawwali and acoustic sufi vocal recital with traditional instrumentation.'],
      ['Electric Pulse Arena', 'MMRDA Grounds', 'Bandra Kurla Complex', 'Mumbai', 'SubBass Live', 1999, 1200, '/images/hero-concert.jpg', false, 'High-tempo electronic dance showcase with synchronized laser visuals.'],
      ['Deccan Acoustic Nights', 'Shilpakala Vedika', 'HITEC City, Madhapur', 'Hyderabad', 'Deccan Chords', 849, 450, '/images/event-concert.jpg', false, 'Live acoustic singer-songwriter showcase from Hyderabad and Chennai artists.'],
      ['Synthwave Bengaluru', 'Jayamahal Palace Grounds', 'Jayamahal Road', 'Bengaluru', 'Neon Pulse Audio', 1299, 700, '/images/event-concert.jpg', false, 'Retro-futuristic synth pop and live electronic band night under the stars.'],
      ['Raga & Symphony Fusion', 'NCPA Tata Theatre', 'Nariman Point', 'Mumbai', 'Kalakshetra Ensemble', 1599, 380, '/images/event-sufi.jpg', false, 'Classical Hindustani sitar and Western chamber strings concert.'],
      ['Rocktober Tour Pune', 'Mahalaxmi Lawns', 'Karve Nagar', 'Pune', 'Amped India', 1199, 550, '/images/event-rock.jpg', false, 'Hard rock and classic rock tribute bands performing full-set stadium anthems.'],
      ['Marina Sunset Jazz', 'Sir Mutha Concert Hall', 'Chetpet', 'Chennai', 'Blue Note Madras', 949, 300, '/images/event-concert.jpg', false, 'Brass quartet, upright bass, and saxophone jazz collective live performance.'],
      ['Pink City Folk Concert', 'Birla Auditorium', 'Statue Circle', 'Jaipur', 'Desert Strings', 799, 420, '/images/event-sufi.jpg', false, 'Rajasthani folk fusion with modern percussion and acoustic guitar sets.'],
      ['Calcutta Pop Collective', 'Nazrul Mancha', 'Southern Avenue', 'Kolkata', 'Hooghly Live', 899, 500, '/images/event-concert.jpg', false, 'Contemporary Bengali and Hindi pop vocalists performing live with full band.'],
      ['Midnight Unplugged Session', 'Phoenix Marketcity Courtyard', 'Whitefield', 'Bengaluru', 'Indie Echoes', 699, 260, '/images/event-concert.jpg', false, 'Late-evening stripped-back unplugged showcase featuring emerging vocalists.'],
      ['Bollywood Retro Gala', 'Siri Fort Auditorium', 'August Kranti Marg', 'Delhi', 'Golden Era Live', 1399, 520, '/images/event-concert.jpg', false, 'Live orchestra celebrating iconic 70s, 80s, and 90s film melodies.'],
      ['Metalhead Underground', 'AntiSOCIAL', 'Lower Parel', 'Mumbai', 'Iron Riff Collective', 999, 240, '/images/event-rock.jpg', false, 'Progressive and heavy metal showcase featuring four touring guitar acts.'],
      ['Carnatic Fusion Night', 'Chowdiah Memorial Hall', 'Malleswaram', 'Bengaluru', 'Laya Tarang', 1099, 340, '/images/event-sufi.jpg', false, 'Violin, mridangam, and contemporary bass fusion concert.'],
      ['Sabarmati Riverside Concert', 'Riverfront Amphitheatre', 'Paldi', 'Ahmedabad', 'Gujarat Live Arts', 749, 480, '/images/event-concert.jpg', false, 'Open-air twilight music gathering along the Sabarmati promenade.'],
      ['Chandigarh Punjabi Beats', 'Tagore Theatre Grounds', 'Sector 18', 'Chandigarh', 'Five Rivers Live', 1249, 650, '/images/hero-concert.jpg', false, 'High-energy Punjabi pop and bhangra dhol concert night.'],
      ['Kochi Harbour Indie', 'Bolgatty Palace Lawns', 'Mulavukad', 'Kochi', 'Malabar Sound', 899, 400, '/images/event-rock.jpg', false, 'Coastal indie rock and Malayalam contemporary fusion bands live by the backwaters.'],
      ['Lucknow Mehfil-e-Ghazal', 'Indira Gandhi Pratishthan', 'Gomti Nagar', 'Lucknow', 'Awadh Heritage Arts', 1149, 350, '/images/event-sufi.jpg', false, 'Classical ghazal and semi-classical thumri evening with harmonium and tabla.'],
      ['Alt-Pop Arena Night', 'Gachibowli Indoor Arena', 'Gachibowli', 'Hyderabad', 'Verve Touring', 1499, 750, '/images/event-concert.jpg', false, 'Chart-topping indie-pop production with full visual stage rigging.'],
      ['Grand Finale Rock Showcase', 'D.Y. Patil Amphitheatre', 'Nerul', 'Mumbai', 'StageWave Live', 1699, 900, '/images/event-rock.jpg', false, 'Closing stadium rock lineup featuring five headlining guitar bands.'],
    ],
  },
  {
    slug: 'sports',
    name: 'Sports',
    prefix: 'SPT',
    sortOrder: 2,
    items: [
      ['International Cricket Derby', 'Eden Gardens', 'B.B.D. Bagh', 'Kolkata', 'Premier Cricket League', 1299, 1500, '/images/event-sports.jpg', true, 'Floodlit T20 stadium clash between top franchise batting and bowling lineups.'],
      ['Super League Football Cup', 'Salt Lake Stadium', 'Bidhannagar', 'Kolkata', 'Indian Football Union', 799, 1200, '/images/event-football.jpg', false, '90-minute evening football derby under stadium floodlights.'],
      ['National Badminton Masters', 'Gachibowli Badminton Hall', 'Gachibowli', 'Hyderabad', 'Shuttle Pro India', 599, 450, '/images/event-badminton.svg', false, 'Men and women singles quarterfinals featuring top national shuttlers.'],
      ['Pro Basketball Showdown', 'Indira Gandhi Indoor Arena', 'ITO Road', 'Delhi', 'HoopNation League', 699, 600, '/images/event-basketball.svg', false, 'Fast-paced 4-quarter indoor basketball championship clash.'],
      ['Chennai Open Tennis Finals', 'SDAT Tennis Stadium', 'Nungambakkam', 'Chennai', 'South Coast Tennis', 999, 500, '/images/event-tennis.svg', false, 'ATP-format hardcourt singles and doubles championship matches.'],
      ['Pro Kabaddi Mat Clash', 'Sree Kanteerava Indoor', 'Sampangi Rama Nagar', 'Bengaluru', 'MatKings Kabaddi', 649, 700, '/images/event-kabaddi.svg', false, 'High-intensity kabaddi league double-header under indoor arena lights.'],
      ['Mumbai T20 Night Challenge', 'Wankhede Stadium', 'Churchgate', 'Mumbai', 'West Coast Cricket', 1499, 1400, '/images/event-sports.jpg', false, 'Evening coastal stadium T20 fixture with full fan zones.'],
      ['Delhi Capitals vs Challengers T20', 'Arun Jaitley Stadium', 'Bahadur Shah Zafar Marg', 'Delhi', 'Northern Cricket Board', 1199, 1100, '/images/event-sports.jpg', false, 'Day-night cricket showdown at the capital fortress.'],
      ['Goa-Mumbai Football Classic', 'Mumbai Football Arena', 'Andheri West', 'Mumbai', 'West Zone FC', 749, 800, '/images/event-football.jpg', false, 'Crucial league-stage football fixture between coastal rivals.'],
      ['Jaipur Pink Kabaddi Night', 'Sawai Mansingh Indoor', 'Janpath', 'Jaipur', 'Rajputana Raiders', 549, 650, '/images/event-kabaddi.svg', false, 'Prime-time kabaddi mat action with two marquee defending squads.'],
      ['Bengaluru Slam Basketball', 'Koramangala Indoor Stadium', 'Koramangala', 'Bengaluru', 'Deccan Hoops', 599, 480, '/images/event-basketball.svg', false, '3x3 dunk showcase and full-court regional championship final.'],
      ['Pune Racquet Badminton Open', 'Balewadi Sports Complex', 'Mahalunge', 'Pune', 'Deccan Shuttle Assoc', 499, 420, '/images/event-badminton.svg', false, 'Mixed doubles and singles badminton knockout rounds.'],
      ['Ahmedabad Cricket Super Clash', 'Narendra Modi Stadium', 'Motera', 'Ahmedabad', 'Gujarat Cricket Guild', 1399, 1800, '/images/event-sports.jpg', false, 'High-capacity stadium T20 exhibition match under lights.'],
      ['Kochi Blasters Football Derby', 'JLN International Stadium', 'Kaloor', 'Kochi', 'Kerala Football Club', 699, 1000, '/images/event-football.jpg', false, 'Electric football atmosphere featuring high-press attacking squads.'],
      ['Chandigarh Hardcourt Tennis', 'CLTA Tennis Complex', 'Sector 10', 'Chandigarh', 'North India Tennis', 749, 360, '/images/event-tennis.svg', false, 'Weekend tennis open semifinals and finals.'],
      ['Lucknow Turf T20 Encounter', 'Ekana Cricket Stadium', 'Gomti Nagar Extension', 'Lucknow', 'Awadh Cricket Club', 999, 1200, '/images/event-sports.jpg', false, 'Floodlit 20-over thriller in one of India newest venues.'],
      ['Hyderabad Hoop Classic', 'LB Indoor Stadium', 'Fateh Maidan', 'Hyderabad', 'South Hoops League', 549, 500, '/images/event-basketball.svg', false, 'Inter-city basketball doubleheader with halftime skills contest.'],
      ['Chennai Kabaddi Arena', 'Nehru Indoor Stadium', 'Periyamet', 'Chennai', 'Tamizh Mat League', 599, 600, '/images/event-kabaddi.svg', false, 'Crucial playoff eliminator on the indoor kabaddi mat.'],
      ['Kolkata Badminton Premier', 'Netaji Indoor Stadium', 'Eden Gardens Road', 'Kolkata', 'Bengal Shuttle Club', 549, 520, '/images/event-badminton.svg', false, 'Team-format badminton tie with international guest players.'],
      ['Champions Trophy Cricket Exhibition', 'M. Chinnaswamy Stadium', 'MG Road', 'Bengaluru', 'Karnataka Cricket', 1599, 1350, '/images/event-sports.jpg', false, 'Power-hitting exhibition cricket night in the heart of Bengaluru.'],
    ],
  },
  {
    slug: 'theatre',
    name: 'Theatre',
    prefix: 'THR',
    sortOrder: 3,
    items: [
      ['The Last Act Drama', 'Prithvi Theatre', 'Juhu Church Rd', 'Mumbai', 'Motley Stage Guild', 799, 220, '/images/event-theatre.jpg', true, 'Gripping contemporary two-act ensemble drama exploring memory and truth.'],
      ['Monsoon Musical Showcase', 'NMACC Grand Theatre', 'Bandra Kurla Complex', 'Mumbai', 'Stagecraft Musicals', 1499, 650, '/images/event-musical.svg', false, 'Original theatrical musical featuring live vocals, choreography, and full orchestra.'],
      ['The Clockwork Chronicles', 'Ranga Shankara', 'JP Nagar', 'Bengaluru', 'Nautanki Ensemble', 599, 280, '/images/event-drama.svg', false, 'Witty period mystery set inside a heritage railway station.'],
      ['Shadows of Old Delhi', 'Shri Ram Centre', 'Mandi House', 'Delhi', 'NSD Repertory', 499, 340, '/images/event-theatre.jpg', false, 'Historically inspired stage play woven with live Hindustani theatre music.'],
      ['Waiting by the Harbour', 'Museum Theatre', 'Egmore', 'Chennai', 'Madras Players', 649, 260, '/images/event-drama.svg', false, 'Poignant family drama staged in historic colonial theatre acoustics.'],
      ['A Chorus of Stars Musical', 'Bal Gandharva Rang Mandir', 'Jangli Maharaj Rd', 'Pune', 'Deccan Broadway', 1199, 450, '/images/event-musical.svg', false, 'High-energy family musical with 24 performers and live pit musicians.'],
      ['The Glass Courtyard', 'Jagriti Theatre', 'Whitefield', 'Bengaluru', 'Threshold Stage', 699, 200, '/images/event-theatre.jpg', false, 'Intimate chamber play examining architecture, ambition, and family ties.'],
      ['Tales of Rabindranath Stage', 'Academy of Fine Arts', 'Cathedral Road', 'Kolkata', 'Banga Natya Sangha', 549, 300, '/images/event-drama.svg', false, 'Classic literary adaptation presented with evocative minimalist stagecraft.'],
      ['Echoes at Midnight', 'Lamakaan Courtyard', 'Banjara Hills', 'Hyderabad', 'Sutradhar Theatre', 449, 160, '/images/event-theatre.jpg', false, 'Experimental black-box play combining monologue and live cello.'],
      ['Jaipur Royal Musical', 'Jawahar Kala Kendra', 'JLN Marg', 'Jaipur', 'Rangmanch Rajasthan', 899, 380, '/images/event-musical.svg', false, 'Folk-theatre musical blending Kathak storytelling with dramatic chorus.'],
      ['The Fifth Witness', 'St. Andrews Auditorium', 'Bandra West', 'Mumbai', 'Courtroom Stage Co.', 899, 420, '/images/event-drama.svg', false, 'Taut courtroom thriller keeping the audience guessing until the closing curtain.'],
      ['Letters Unsent Drama', 'Akshara Theatre', 'Baba Kharak Singh Marg', 'Delhi', 'Capital Repertory', 549, 180, '/images/event-theatre.jpg', false, 'Two-person epistolary drama spanning four decades of friendship.'],
      ['Symphony of Shadows', 'Tagore Theatre', 'Sector 18', 'Chandigarh', 'Doaba Stage Arts', 699, 320, '/images/event-musical.svg', false, 'Theatrical dance-drama pairing shadow puppetry with live percussion.'],
      ['Coastal Voices Stage Play', 'Kala Academy Amphitheatre', 'Campal', 'Kochi', 'Backwater Stage', 599, 260, '/images/event-theatre.jpg', false, 'Award-winning bilingual stage production on coastal folklore.'],
      ['Merchant of Monsoon', 'Thakorbhai Desai Hall', 'Law Garden', 'Ahmedabad', 'Sabarmati Players', 649, 340, '/images/event-drama.svg', false, 'Fresh Gujarati-English adaptation of classic comedy of errors.'],
      ['The Velvet Curtain Revue', 'Royal Opera House', 'Charni Road', 'Mumbai', 'Heritage Stage Co.', 1599, 480, '/images/event-musical.svg', false, 'Opulent theatrical revue celebrating acoustic theatre and classic Arias.'],
      ['Three Acts in November', 'Bhimsen Joshi Kalamandir', 'Aundh', 'Pune', 'Stagewise India', 599, 280, '/images/event-theatre.jpg', false, 'Fast-paced domestic satire full of sharp comic timing and heart.'],
      ['Nawab Court Chronicles', 'Sangeet Natak Akademi', 'Gomti Nagar', 'Lucknow', 'Ganga Jamuni Stage', 749, 350, '/images/event-drama.svg', false, 'Period drama steeped in Urdu poetry and classical court intrigue.'],
      ['Starlight Express Theatre', 'Chowdiah Hall Stage', 'Malleswaram', 'Bengaluru', 'Spark Musical Co.', 1099, 400, '/images/event-musical.svg', false, 'Youthful musical theatre adventure for families and theatre fans.'],
      ['Curtain Call Anthology', 'Kamani Stage', 'Mandi House', 'Delhi', 'Apex Dramatics', 849, 360, '/images/event-theatre.jpg', false, 'Three acclaimed one-act plays presented back-to-back in one evening.'],
    ],
  },
  {
    slug: 'comedy',
    name: 'Comedy',
    prefix: 'CMD',
    sortOrder: 4,
    items: [
      ['Stand-up Comedy Special', 'The Habitat', 'Khar West', 'Mumbai', 'LaughTrack Live', 699, 180, '/images/event-comedy.jpg', true, '90-minute solo observational stand-up comedy taping.'],
      ['Delhi Crowd Work Chaos', 'Canvas Laugh Club', 'Noida Sector 18', 'Delhi', 'MicDrop India', 599, 220, '/images/event-comedy.jpg', false, 'Unscripted audience crowd-work stand-up lineup featuring four comics.'],
      ['Bengaluru Tech Roast', 'MLR Convention Centre', 'JP Nagar', 'Bengaluru', 'Startup Laughs', 799, 340, '/images/event-comedy.jpg', false, 'Satirical comedy hour poking fun at sprint meetings, funding decks, and traffic.'],
      ['Hyderabad Biryani Comedy', 'KLN Prasad Auditorium', 'Red Hills', 'Hyderabad', 'Deccan Gags', 549, 280, '/images/event-comedy.jpg', false, 'Bilingual Hindi-Telugu-English stand-up comedy triple bill.'],
      ['Pune Hostel Stories Live', 'Balgandharva Hall', 'Deccan Gymkhana', 'Pune', 'Poona Punchlines', 499, 320, '/images/event-comedy.jpg', false, 'Relatable college nostalgia, roommate tales, and dry wit.'],
      ['South Coast Improv Night', 'Medai The Stage', 'Alwarpet', 'Chennai', 'Madras Improv Co.', 599, 150, '/images/event-comedy.jpg', false, 'Whose-Line-style live improv games driven completely by audience prompts.'],
      ['Kolkata Adda & Comedy', 'Kala Mandir Basement', 'Shakespeare Sarani', 'Kolkata', 'Banga Hasya Club', 549, 240, '/images/event-comedy.jpg', false, 'Sharp storytelling comedy set celebrating family banter and city quirks.'],
      ['Late Night Mic Uncensored', 'J Spot Comedy Club', 'Bandra West', 'Mumbai', 'AfterHours Comedy', 649, 140, '/images/event-comedy.jpg', false, 'New material showcase from touring headliners testing fresh punchlines.'],
      ['Jaipur Chai & Chuckles', 'Maharana Pratap Auditorium', 'Vidhyadhar Nagar', 'Jaipur', 'Pink City Comics', 499, 260, '/images/event-comedy.jpg', false, 'Clean family-friendly stand-up evening for weekend audiences.'],
      ['Chandigarh Roadtrip Laughs', 'Tagore Mini Auditorium', 'Sector 18', 'Chandigarh', 'North Mic Collective', 599, 200, '/images/event-comedy.jpg', false, 'High-energy Punjabi and Hindi observational comedy set.'],
      ['Ahmedabad Gujarati Comedy Hour', 'HK Hall Auditorium', 'Ashram Road', 'Ahmedabad', 'Sabarmati Standup', 499, 250, '/images/event-comedy.jpg', false, 'Regional stand-up special mixing family business stories and witty satire.'],
      ['Office Life Survival Show', 'Kingdom of Dreams Studio', 'Sector 29', 'Delhi', 'Corporate Escape', 749, 300, '/images/event-comedy.jpg', false, 'Relatable workplace comedy on appraisals, Zoom calls, and Friday deadlines.'],
      ['Kochi Backwater Standup', 'JT Pac', 'Tripunithura', 'Kochi', 'Southern Chuckles', 549, 220, '/images/event-comedy.jpg', false, 'Malayalam and English stand-up double feature.'],
      ['Lucknow Wit & Satire', 'Rai Umanath Bali Hall', 'Qaiserbagh', 'Lucknow', 'Awadh Laughs', 449, 240, '/images/event-comedy.jpg', false, 'Storytelling comedy inspired by subtle Lucknowi humor and literature.'],
      ['All-Star 5 Comic Lineup', 'Good Shepherd Auditorium', 'Residency Road', 'Bengaluru', 'Punchline Syndicate', 899, 420, '/images/event-comedy.jpg', false, 'Five national comedy festival favorites sharing one marathon evening stage.'],
      ['Married vs Single Comedy Clash', 'Bal Gandharva Theatre', 'Bandra West', 'Mumbai', 'Two Sides Comedy', 799, 360, '/images/event-comedy.jpg', false, 'Debate-style stand-up battle pitting four comedians in comedic teams.'],
      ['Sunday Brunch Comedy Club', 'The Laugh Store', 'DLF CyberHub', 'Delhi', 'Weekend Giggle', 699, 180, '/images/event-comedy.jpg', false, 'Lighthearted daytime comedy showcase perfect for Sunday outings.'],
      ['Engineering Regrets Special', 'Shilpakala Studio', 'Madhapur', 'Hyderabad', 'Degree Laughs', 599, 260, '/images/event-comedy.jpg', false, 'Nostalgic comedy hour on campus exams, placements, and career twists.'],
      ['The Crowd-Work Experiment', 'Phoenix Arena Lounge', 'Viman Nagar', 'Pune', 'LivePrompt Comics', 549, 170, '/images/event-comedy.jpg', false, 'Zero-script comedy hour fueled solely by front-row conversations.'],
      ['Grand Year-End Comedy Gala', 'Shanmukhananda Hall', 'Sion East', 'Mumbai', 'StagePass Comedy', 999, 700, '/images/event-comedy.jpg', false, 'Mega auditorium stand-up celebration with six headlining comics.'],
    ],
  },
  {
    slug: 'conference',
    name: 'Conferences',
    prefix: 'CNF',
    sortOrder: 5,
    items: [
      ['India Technology Summit', 'Bharat Mandapam', 'Pragati Maidan', 'Delhi', 'TechIndia Guild', 2499, 800, '/images/event-conference.jpg', true, 'Flagship engineering, distributed AI systems, and cloud architecture summit.'],
      ['Bengaluru DevOps & Cloud Con', 'NIMHANS Convention Centre', 'Hosur Road', 'Bengaluru', 'CloudNative India', 1899, 550, '/images/event-conference.jpg', false, 'Two-track systems conference covering Kubernetes, SRE, and Postgres scaling.'],
      ['FinTech Builders Forum', 'Jio World Convention Centre', 'Bandra Kurla Complex', 'Mumbai', 'Payments Council', 2999, 600, '/images/event-conference.jpg', false, 'Executive and technical sessions on UPI rails, fraud ML, and compliance.'],
      ['AI Systems Architecture Day', 'HICC Novotel', 'HITEC City', 'Hyderabad', 'Vector Guild', 1999, 500, '/images/event-conference.jpg', false, 'Production LLM evaluation, RAG latency engineering, and GPU inference talks.'],
      ['Frontend Engineering Conf', 'Conrad Conference Ballroom', 'Koregaon Park', 'Pune', 'ReactIndia Guild', 1499, 380, '/images/event-conference.jpg', false, 'Deep dives on React Server Components, Core Web Vitals, and design systems.'],
      ['SaaS Growth & Product Summit', 'ITC Grand Chola', 'Guindy', 'Chennai', 'South SaaS Alliance', 2199, 420, '/images/event-conference.jpg', false, 'B2B GTM playbooks, enterprise pricing, and retention analytics.'],
      ['Security & AppSec India', 'Taj Palace Convention', 'Chanakyapuri', 'Delhi', 'ZeroTrust Collective', 1799, 400, '/images/event-conference.jpg', false, 'Offensive security demos, IAM hardening, and supply-chain defense briefings.'],
      ['Founder Capital Conclave', 'Taj Lands End Ballroom', 'Bandra West', 'Mumbai', 'VentureBridge India', 3499, 300, '/images/event-conference.jpg', false, 'Seed-to-Series B founder roundtables, live pitch reviews, and investor panels.'],
      ['Data & Analytics Summit', 'Sheraton Grand', 'Whitefield', 'Bengaluru', 'DataOps Guild', 1699, 450, '/images/event-conference.jpg', false, 'Lakehouse governance, streaming pipelines, and real-time BI workflows.'],
      ['Open Source India Forum', 'Biswa Bangla Convention', 'New Town', 'Kolkata', 'FOSS Bharat', 999, 600, '/images/event-conference.jpg', false, 'Community maintainer keynotes, contributor sprints, and Linux talks.'],
      ['Design Systems & UX Conf', 'Le Meridien Ballroom', 'Raja Bahadur Mill Rd', 'Pune', 'CraftUX Collective', 1399, 320, '/images/event-conference.jpg', false, 'Accessibility standards, multi-brand token architecture, and UX research.'],
      ['ClimateTech Innovation Day', 'Mahatma Mandir', 'Sector 13C', 'Ahmedabad', 'GreenGrid India', 1499, 500, '/images/event-conference.jpg', false, 'EV battery infrastructure, grid storage, and carbon accounting platforms.'],
      ['Mobile & Cross-Platform Conf', 'Hotel Lalit', 'Barakhamba Road', 'Delhi', 'AppCraft Guild', 1599, 350, '/images/event-conference.jpg', false, 'React Native, Flutter, Swift concurrency, and mobile observability sessions.'],
      ['HealthTech & MedAI Symposium', 'T-Hub Phase 2', 'Raidurgam', 'Hyderabad', 'BioInnovate India', 1899, 340, '/images/event-conference.jpg', false, 'Digital diagnostics, interoperability standards, and hospital workflows.'],
      ['D2C Commerce & Retail Expo', 'Bombay Exhibition Centre', 'Goregaon East', 'Mumbai', 'RetailPulse', 1699, 700, '/images/event-conference.jpg', false, 'Omnichannel fulfillment, retention loops, and marketplace unit economics.'],
      ['Jaipur Heritage & Smart Cities', 'JECC Sitapura', 'Tonk Road', 'Jaipur', 'CivicTech Forum', 1199, 480, '/images/event-conference.jpg', false, 'Urban mobility, civic GIS, and sustainable tourism infrastructure talks.'],
      ['DeepTech Hardware Summit', 'IIT Madras Research Park', 'Taramani', 'Chennai', 'Silicon Guild', 1599, 360, '/images/event-conference.jpg', false, 'Semiconductor packaging, robotics actuation, and edge AI deployment.'],
      ['Kochi Maritime & Logistics Tech', 'Le Meridien Convention', 'Maradu', 'Kochi', 'PortTech India', 1499, 380, '/images/event-conference.jpg', false, 'Port automation, cold-chain IoT telemetry, and freight visibility platforms.'],
      ['Chandigarh AgriTech Forum', 'CII Convention Centre', 'Sector 31', 'Chandigarh', 'AgroNext India', 1099, 400, '/images/event-conference.jpg', false, 'Precision irrigation, drone imaging, and cooperative supply networks.'],
      ['Annual Engineering Leadership Summit', 'BIEC Hall 4', 'Tumkur Road', 'Bengaluru', 'ScaleEng Collective', 2499, 650, '/images/event-conference.jpg', false, 'VP Engineering and Staff+ tracks on platform teams and architecture decisions.'],
    ],
  },
  {
    slug: 'festivals',
    name: 'Festivals',
    prefix: 'FES',
    sortOrder: 6,
    items: [
      ['Sundown Music & Arts Fest', 'Vagator Hilltop Lawns', 'Anjuna Coast', 'Mumbai', 'Horizon Festivals', 1999, 1500, '/images/event-festival.jpg', true, 'Multi-stage sunset outdoor festival blending electronic, indie, and art installations.'],
      ['Delhi Winter Lantern Carnival', 'JLN Lawns', 'Lodhi Road', 'Delhi', 'Capital Culture Fest', 799, 900, '/images/event-festival.jpg', false, 'Illuminated evening festival featuring culinary pop-ups, bands, and street theatre.'],
      ['Deccan Folk & Indie Weekender', 'Hitex Exhibition Grounds', 'Izzathnagar', 'Hyderabad', 'SouthPulse Fest', 1299, 1000, '/images/event-festival.jpg', false, 'Two-day outdoor stage gathering celebrating regional indie and folk artists.'],
      ['Bengaluru Craft & Sound Fest', 'Nice Grounds', 'Madavara', 'Bengaluru', 'Echoes Collective', 1499, 1100, '/images/event-rock.jpg', false, 'Open-air live band stages paired with artisan food trucks and vinyl stalls.'],
      ['Pune Bacardi-Style Weekender', 'Laxmi Lawns', 'Magarpatta', 'Pune', 'MultiStage Live', 1599, 1200, '/images/event-festival.jpg', false, 'Three simultaneous music stages hosting hip-hop, rock, and acoustic sets.'],
      ['Jaipur Desert Moon Festival', 'Nahargarh Foothills', 'Amer Road', 'Jaipur', 'Sandstone Events', 1399, 850, '/images/event-festival.jpg', false, 'Heritage courtyard festival showcasing Rajasthani folk troupes and fire-light dining.'],
      ['Kolkata Book & Folk Mela', 'Central Park Grounds', 'Salt Lake', 'Kolkata', 'Eastern Heritage Trust', 499, 1000, '/images/event-festival.jpg', false, 'Literary talks, baul music stages, and independent publishing booths.'],
      ['Chennai Margazhi Cultural Fest', 'Island Grounds', 'Park Town', 'Chennai', 'Madras Music Guild', 699, 800, '/images/event-festival.jpg', false, 'Evening celebration of classical rhythms, dance ensembles, and South Indian culinary fairs.'],
      ['Ahmedabad Kite & Light Fest', 'Sabarmati Lawns', 'Usmanpura', 'Ahmedabad', 'Gujarat Utsav', 599, 950, '/images/event-festival.jpg', false, 'LED night-kite showcase paired with folk music and artisan crafts market.'],
      ['Kochi Biennale Sound Night', 'Aspinwall Courtyard', 'Fort Kochi', 'Kochi', 'Harbour Curators', 999, 600, '/images/event-festival.jpg', false, 'Ambient soundscapes, visual projection mapping, and experimental music sets.'],
      ['Chandigarh Harvest Festival', 'Leisure Valley', 'Sector 10', 'Chandigarh', 'Doaba Cultural Guild', 649, 900, '/images/event-festival.jpg', false, 'Dhol performances, artisan bazaars, and live folk-rock evening concerts.'],
      ['Lucknow Awadh Food & Music Fest', 'Janeshwar Mishra Park', 'Gomti Nagar', 'Lucknow', 'Nawab Culinary Guild', 599, 850, '/images/event-festival.jpg', false, 'Traditional Awadhi street food pavilions paired with sufi stage performances.'],
      ['Spring Indie Meadow Fest', 'Mahalaxmi Racecourse Turf', 'Worli', 'Mumbai', 'GreenStage India', 1799, 1300, '/images/event-rock.jpg', false, 'Day-to-night open lawn festival with 10 touring alternative acts.'],
      ['Himalayan Sound Preview Delhi', 'Sunder Nursery Lawns', 'Nizamuddin', 'Delhi', 'Mountain Echoes', 1499, 700, '/images/event-festival.jpg', false, 'Acoustic mountain folk and indie electronic collective under garden canopies.'],
      ['Bengaluru Neon Street Carnival', 'Phoenix Courtyard', 'Mahadevapura', 'Bengaluru', 'NightMarket Live', 899, 750, '/images/event-festival.jpg', false, 'Street-dance cyphers, neon murals, and hip-hop DJ showcases.'],
      ['Hyderabad Monsoon Film & Music', 'Ramoji Open Arena', 'Abdullapurmet', 'Hyderabad', 'CineSound Fest', 1199, 950, '/images/event-festival.jpg', false, 'Outdoor score concerts celebrating classic cinema soundtracks under clear skies.'],
      ['Pune Acoustic Garden Weekend', 'Empress Botanical Grounds', 'Camp', 'Pune', 'GreenNote Collective', 849, 600, '/images/event-festival.jpg', false, 'Laid-back picnic blankets, indie songwriters, and coffee roaster pop-ups.'],
      ['Bengal New Year Cultural Fair', 'Eco Park Amphitheatre', 'New Town', 'Kolkata', 'Shantiniketan Live', 699, 850, '/images/event-festival.jpg', false, 'Traditional folk dance, contemporary bands, and handicraft pavilions.'],
      ['Marina Beach Rhythm Carnival', 'VGP Golden Turf', 'ECR', 'Chennai', 'Coastline Live', 1099, 900, '/images/event-festival.jpg', false, 'Breezy coastal festival with percussion circles and sunset DJ sets.'],
      ['India Indie Mega Festival', 'DY Patil Grounds', 'Navi Mumbai', 'Mumbai', 'Apex Live India', 2199, 1600, '/images/event-rock.jpg', false, 'Flagship multi-genre music weekend closing the festival season.'],
    ],
  },
  {
    slug: 'workshops',
    name: 'Workshops',
    prefix: 'WRK',
    sortOrder: 7,
    items: [
      ['Full-Stack TypeScript Bootcamp', 'WeWork Galaxy', 'Residency Road', 'Bengaluru', 'CodeCraft Academy', 1499, 60, '/images/event-workshop.jpg', true, 'Hands-on full-day workshop building typed Express and React production apps with TDD.'],
      ['Analog Photography & Darkroom Lab', 'Harkat Studios', 'Versova', 'Mumbai', 'FilmGrain Collective', 1299, 30, '/images/event-workshop.jpg', false, 'Practical 35mm exposure, manual metering, and black-and-white print developing.'],
      ['Artisan Pottery Wheel Intensive', 'Clayground Studio', 'Hauz Khas', 'Delhi', 'Mitti Craft Studio', 1199, 25, '/images/event-workshop.jpg', false, 'Beginner-friendly ceramic throwing and glazing session including clay materials.'],
      ['UI/UX Prototyping with Figma', '91springboard Studio', 'Baner', 'Pune', 'PixelGuild India', 999, 50, '/images/event-workshop.jpg', false, 'Interactive components, auto-layout, variables, and rapid usability testing.'],
      ['Pour-Over & Specialty Coffee Lab', 'Roastery House', 'Banjara Hills', 'Hyderabad', 'BeanCraft India', 899, 28, '/images/event-workshop.jpg', false, 'Dialing grind sizes, V60 extraction chemistry, and sensory cupping lab.'],
      ['Watercolor Botanical Illustration', 'Cholamandal Artists Studio', 'Injambakkam', 'Chennai', 'Brush & Leaf', 849, 35, '/images/event-workshop.jpg', false, 'Guided wet-on-wet watercolor techniques for botanical sketching.'],
      ['Sourdough Baking & Fermentation', 'Crust & Crumb Kitchen', 'Ballygunge', 'Kolkata', 'WildYeast Studio', 1399, 24, '/images/event-workshop.jpg', false, 'Live starter care, hydration shaping, and artisan oven scoring workshop.'],
      ['PostgreSQL Query Performance Lab', 'Indiqube Orion', 'Koramangala', 'Bengaluru', 'DataGuild Labs', 1599, 55, '/images/event-workshop.jpg', false, 'EXPLAIN ANALYZE diagnostics, B-tree vs GIN indexing, and transaction locking.'],
      ['Storytelling & Screenwriting Lab', 'Prithvi Workshop Studio', 'Juhu', 'Mumbai', 'ScriptSmiths', 1199, 40, '/images/event-workshop.jpg', false, 'Scene tension, dialogue subtext, and three-act structural breakdown workshop.'],
      ['Block Printing Heritage Workshop', 'Anokhi Craft Studio', 'C-Scheme', 'Jaipur', 'Handloom Guild', 949, 32, '/images/event-workshop.jpg', false, 'Traditional wooden block carving and natural indigo dye textile printing.'],
      ['Public Speaking & Stage Presence', 'Connaught Executive Hub', 'Connaught Place', 'Delhi', 'OratorLabs India', 1099, 45, '/images/event-workshop.jpg', false, 'Vocal projection, structured storytelling, and handling Q&A under pressure.'],
      ['Docker & Kubernetes Hands-On Lab', 'T-Hub Training Room', 'Madhapur', 'Hyderabad', 'CloudForge Academy', 1499, 60, '/images/event-workshop.jpg', false, 'Multi-stage Dockerfiles, health checks, and GitOps deployment pipelines.'],
      ['Acoustic Fingerstyle Guitar Clinic', 'Bajaao Studio', 'Andheri East', 'Mumbai', 'StringTheory India', 999, 35, '/images/event-workshop.jpg', false, 'Percussive acoustic grooves, alternate tunings, and arrangement tips.'],
      ['Calligraphy & Brush Lettering', 'Conflictorium Studio', 'Mirzapur', 'Ahmedabad', 'InkCraft Collective', 799, 30, '/images/event-workshop.jpg', false, 'Modern Devanagari and Latin brush pen stroke fundamentals.'],
      ['Product Management Case Sprint', 'Bhive Hub', 'HSR Layout', 'Bengaluru', 'PMFoundry', 1299, 65, '/images/event-workshop.jpg', false, 'Live teardown of discovery interviews, prioritization, and metric trees.'],
      ['Terrarium & Urban Plant Craft', 'Greenhouse Studio', 'Kothrud', 'Pune', 'Botanica Labs', 899, 30, '/images/event-workshop.jpg', false, 'Build and seal a self-sustaining moss and fern glass terrarium.'],
      ['AI Prompting & Workflow Automation', 'CoWrks CyberCity', 'DLF Phase 2', 'Delhi', 'AgentCraft Studio', 1399, 70, '/images/event-workshop.jpg', false, 'Structured outputs, evaluation harnesses, and reproducible tool workflows.'],
      ['Woodblock Printmaking Workshop', 'Kochi Arts Lab', 'Mattancherry', 'Kochi', 'Harbour Printmakers', 999, 25, '/images/event-workshop.jpg', false, 'Lino and wood relief carving pulled by hand on archival cotton paper.'],
      ['Financial Modeling & SaaS Metrics', 'Sector 17 Hub', 'Sector 17', 'Chandigarh', 'UnitEcon Lab', 1199, 50, '/images/event-workshop.jpg', false, 'Cohort retention analysis, CAC payback, and clean spreadsheet forecasting.'],
      ['Chikankari & Textile Craft Lab', 'Sanatkada Workshop', 'Qaiserbagh', 'Lucknow', 'Awadh Looms', 899, 30, '/images/event-workshop.jpg', false, 'Intricate hand embroidery stitches guided by master Lucknow artisans.'],
    ],
  },
  {
    slug: 'arts',
    name: 'Arts & Culture',
    prefix: 'ART',
    sortOrder: 8,
    items: [
      ['Modern Art Gallery Evening', 'National Gallery Annex', 'Fort', 'Mumbai', 'Kala Curators Guild', 599, 250, '/images/event-arts.jpg', true, 'Curated after-hours walkthrough of contemporary Indian sculpture and canvas installations.'],
      ['Dastangoi Storytelling Night', 'India Habitat Centre', 'Lodhi Road', 'Delhi', 'Dastan Collective', 699, 220, '/images/event-arts.jpg', false, 'Traditional Urdu oral storytelling performance with historical commentary.'],
      ['Bharatanatyam Heritage Recital', 'Kalakshetra Theatre', 'Thiruvanmiyur', 'Chennai', 'Natya Kalavidya', 799, 350, '/images/event-arts.jpg', false, 'Solo and ensemble classical dance recital with live Carnatic ensemble.'],
      ['Jaipur Architecture Walk & Talk', 'Albert Hall Gallery', 'Ram Niwas Garden', 'Jaipur', 'Heritage Walks India', 499, 140, '/images/event-arts.jpg', false, 'Twilight conservation showcase on Rajput domes, fresco restoration, and stone craft.'],
      ['Bengaluru Light & Sculpture Show', 'MAP Museum Courtyard', 'Kasturba Road', 'Bengaluru', 'ArtMap Curators', 649, 300, '/images/event-arts.jpg', false, 'Interactive projection-mapped sculptures and artist panel conversation.'],
      ['Tagore Heritage Art Exhibition', 'Victoria Memorial Annex', 'Maidan', 'Kolkata', 'Bengal Fine Arts', 449, 400, '/images/event-arts.jpg', false, 'Archival prints, modern ink sketches, and curatorial lecture on modern Bengali art.'],
      ['Salar Jung Decorative Arts Tour', 'Salar Jung Gallery', 'Darulshifa', 'Hyderabad', 'Deccan Heritage Trust', 499, 180, '/images/event-arts.jpg', false, 'Guided curator session exploring miniature manuscripts, ceramics, and textiles.'],
      ['Pune Raja Kelkar Craft Showcase', 'Kelkar Art Wing', 'Shukrawar Peth', 'Pune', 'Deccan Artifacts', 449, 160, '/images/event-arts.jpg', false, 'Cultural showcase highlighting regional lamps, brasswork, and musical instruments.'],
      ['Kathakali & Mohiniyattam Evening', 'Durbar Hall Art Centre', 'Ernakulam South', 'Kochi', 'Kerala Kalamandalam', 749, 240, '/images/event-arts.jpg', false, 'Traditional makeup demonstration followed by classical Kerala dance storytelling.'],
      ['Textile & Stepwell Gallery Night', 'Calico Culture Hall', 'Shahibaug', 'Ahmedabad', 'Gujarat Crafts Guild', 599, 200, '/images/event-arts.jpg', false, 'Exhibition celebrating handwoven patola silk and architectural photography.'],
      ['Kathak Solo Showcase', 'Kathak Kendra Auditorium', 'Mandi House', 'Delhi', 'Lucknow Gharana', 699, 260, '/images/event-arts.jpg', false, 'Classical footwork, tatkar rhythms, and live sarangi accompaniment.'],
      ['Contemporary Printmakers Salon', 'Jehangir Art Gallery', 'Kala Ghoda', 'Mumbai', 'Bombay Print Guild', 499, 220, '/images/event-arts.jpg', false, 'Etchings, lithographs, and artist meet-and-greet in Kala Ghoda art precinct.'],
      ['Rock Garden Sculpture Symposium', 'Open Hand Pavilion', 'Sector 1', 'Chandigarh', 'Corbusier Heritage', 499, 280, '/images/event-arts.jpg', false, 'Talks and curated evening exhibit on modernist urban public art.'],
      ['Chhatar Manzil Cultural Salon', 'Bhartendu Natya Academy', 'Gomti Nagar', 'Lucknow', 'Awadh Culture Circle', 549, 210, '/images/event-arts.jpg', false, 'Poetry recitations, classical instrumental solo, and archival exhibition.'],
      ['South Indian Bronze & Stone Expo', 'DakshinaChitra Pavilion', 'Muttukadu', 'Chennai', 'Living Heritage Trust', 549, 250, '/images/event-arts.jpg', false, 'Artisan demonstrations of lost-wax bronze casting and temple woodcarving.'],
      ['Indigo & Earth Pigment Exhibit', 'Chitrakala Parishath', 'Kumara Krupa Rd', 'Bengaluru', 'EarthCanvas India', 499, 280, '/images/event-arts.jpg', false, 'Contemporary works painted exclusively with natural mineral and plant pigments.'],
      ['Pattachitra Folk Art Showcase', 'Birlani Cultural Centre', 'Park Street', 'Kolkata', 'Odisha-Bengal Craft', 549, 220, '/images/event-arts.jpg', false, 'Scroll painters narrating mythological tales through live singing and painted panels.'],
      ['Deccan Calligraphy & Paper Exhibit', 'State Gallery of Art', 'Madhapur', 'Hyderabad', 'Charminar Arts Guild', 499, 240, '/images/event-arts.jpg', false, 'Handcrafted paper manuscripts and contemporary geometric ink exhibitions.'],
      ['Miniature Painting Collectors Salon', 'City Palace Art Annex', 'Tripolia Bazar', 'Jaipur', 'Mewar Art Studio', 799, 150, '/images/event-arts.jpg', false, 'Fine squirrel-hair brush miniature demonstrations and heritage gallery viewing.'],
      ['National Fine Arts Biennale Gala', 'NGMA Main Pavilion', 'Colaba', 'Mumbai', 'India Art Collective', 899, 380, '/images/event-arts.jpg', false, 'Closing gala uniting curators, sculptors, and cultural performers.'],
    ],
  },
];

function buildAllSeedEvents(): SeedEventRecord[] {
  const baseDate = new Date('2027-01-15T18:30:00.000Z').getTime();
  const records: SeedEventRecord[] = [];
  let dayOffset = 0;

  for (const cat of CATEGORY_CATALOG) {
    cat.items.forEach((item, index) => {
      const [
        name,
        venue,
        address,
        city,
        organizer,
        priceInr,
        totalSeats,
        imageUrl,
        isFeatured,
        description,
      ] = item;
      const num = String(index + 1).padStart(3, '0');
      const eventDate = new Date(baseDate + dayOffset * 86400_000);
      dayOffset += 1;

      records.push({
        eventCode: `${cat.prefix}-${num}`,
        name,
        description,
        venue,
        address,
        city,
        category: cat.slug,
        organizer,
        imageUrl,
        isFeatured,
        isPublished: true,
        isDemo: true,
        eventDate,
        priceCents: priceInr * 100,
        totalSeats,
        seatsAvailable: totalSeats,
      });
    });
  }

  return records;
}

async function main(): Promise<void> {
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@example.com').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'ChangeMe123';
  const bcryptCost = Number(process.env.BCRYPT_COST ?? '10');
  const passwordHash = await bcrypt.hash(adminPassword, bcryptCost);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: 'ADMIN' },
    create: {
      name: 'StagePass Admin',
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
    },
  });

  for (const cat of CATEGORY_CATALOG) {
    await prisma.eventCategoryConfig.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, isActive: true, sortOrder: cat.sortOrder },
      create: { slug: cat.slug, name: cat.name, isActive: true, sortOrder: cat.sortOrder },
    });
  }

  const events = buildAllSeedEvents();
  const seededFeatured: Array<{ id: string; priceCents: number; totalSeats: number }> = [];
  for (const evt of events) {
    const saved = await prisma.event.upsert({
      where: { eventCode: evt.eventCode },
      update: {
        name: evt.name,
        description: evt.description,
        venue: evt.venue,
        address: evt.address,
        city: evt.city,
        category: evt.category,
        organizer: evt.organizer,
        imageUrl: evt.imageUrl,
        isFeatured: evt.isFeatured,
        isPublished: evt.isPublished,
        isDemo: evt.isDemo,
        eventDate: evt.eventDate,
        priceCents: evt.priceCents,
        totalSeats: evt.totalSeats,
        seatsAvailable: evt.seatsAvailable,
        deletedAt: null,
      },
      create: {
        ...evt,
        createdBy: admin.id,
      },
    });
    if (evt.isFeatured) {
      seededFeatured.push({
        id: saved.id,
        priceCents: saved.priceCents,
        totalSeats: saved.totalSeats,
      });
    }
  }

  for (const feat of seededFeatured) {
    const gaQty = Math.floor(feat.totalSeats * 0.75);
    const vipQty = feat.totalSeats - gaQty;
    await prisma.ticketTier.upsert({
      where: { eventId_name: { eventId: feat.id, name: 'General Admission' } },
      update: {},
      create: {
        eventId: feat.id,
        name: 'General Admission',
        description: 'Standard stadium & hall entry',
        priceCents: feat.priceCents,
        totalQuantity: gaQty,
        availableQty: gaQty,
        soldQuantity: 0,
        reservedQty: 0,
        isActive: true,
        sortOrder: 1,
      },
    });
    await prisma.ticketTier.upsert({
      where: { eventId_name: { eventId: feat.id, name: 'VIP Lounge' } },
      update: {},
      create: {
        eventId: feat.id,
        name: 'VIP Lounge',
        description: 'Front-row seating & hospitality lounge access',
        priceCents: Math.round(feat.priceCents * 1.8),
        totalQuantity: vipQty,
        availableQty: vipQty,
        soldQuantity: 0,
        reservedQty: 0,
        isActive: true,
        sortOrder: 2,
      },
    });
  }

  const demoPromos = [
    {
      code: 'EARLYBIRD15',
      title: 'Early Bird Privilege',
      description: 'Save 15% (up to ₹400) on upcoming live events.',
      badgeText: 'EARLY BIRD',
      discountLabel: '15% OFF (up to ₹400)',
      discountType: 'percentage',
      discountValue: 15,
      maxDiscountCents: 40000,
      minBookingAmountCents: 50000,
      minTickets: 1,
      totalUsageLimit: 250,
      perUserUsageLimit: 2,
      isActive: true,
      isDemo: true,
      sortOrder: 1,
    },
    {
      code: 'GROUP4PACK',
      title: 'Group Booking Privilege',
      description: 'Flat ₹500 off when booking 4 or more tickets together.',
      badgeText: 'GROUP DEAL',
      discountLabel: '₹500 OFF on 4+ Tickets',
      discountType: 'fixed',
      discountValue: 500,
      maxDiscountCents: null,
      minBookingAmountCents: 200000,
      minTickets: 4,
      totalUsageLimit: 100,
      perUserUsageLimit: 2,
      isActive: true,
      isDemo: true,
      sortOrder: 2,
    },
  ];

  for (const p of demoPromos) {
    await prisma.promotion.upsert({
      where: { code: p.code },
      update: {},
      create: p,
    });
  }

  console.log(
    `Seeded admin (${admin.email}), ${CATEGORY_CATALOG.length} categories, ${events.length} demo events, featured ticket tiers, and ${demoPromos.length} demo promos.`,
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

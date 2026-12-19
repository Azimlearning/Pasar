import { addDays } from "@/lib/dates";
import type { CropId, Farmer, Listing, Unit } from "@/lib/types";

// Every farm here is invented, so none of them has a phone number.
// The first six listings are the ones in the original Lovable prompt.

interface Sample {
  id: string;
  farm: string;
  crop: CropId;
  variety?: string;
  quantity: number;
  unit: Unit;
  price: number;
  district: string;
  picked: number; // days ago
  pickup: string;
}

const samples: Sample[] = [
  { id: "tomato-pak-hamid", farm: "Ladang Pak Hamid", crop: "tomato", quantity: 50, unit: "kg", price: 3.5, district: "kota-setar", picked: 2, pickup: "Collect at the farm gate, 8 am to 12 noon. Bring your own basket." },
  { id: "chilli-siti", farm: "Kebun Siti", crop: "chilli", quantity: 20, unit: "kg", price: 8, district: "kuala-selangor", picked: 1, pickup: "Collect at the farm, or meet at the morning market on Saturday." },
  { id: "corn-ladang-jaya", farm: "Ladang Jaya", crop: "corn", quantity: 200, unit: "cob", price: 2, district: "temerloh", picked: 1, pickup: "Collect at the roadside stall next to the farm, every day until 6 pm." },
  { id: "kangkung-razif", farm: "Kebun Razif", crop: "kangkung", quantity: 80, unit: "bunch", price: 1.5, district: "kinta", picked: 0, pickup: "Collect at the farm before 10 am. Cut fresh each morning." },
  { id: "banana-norzaini", farm: "Ladang Norzaini", crop: "banana", variety: "Berangan", quantity: 30, unit: "kg", price: 5, district: "kota-bharu", picked: 3, pickup: "Collect at the farm house, any day after the afternoon prayer." },
  { id: "brinjal-ah-kow", farm: "Kebun Ah Kow", crop: "brinjal", quantity: 15, unit: "kg", price: 4, district: "batu-pahat", picked: 2, pickup: "Collect at the farm, 9 am to 5 pm. Message first." },

  { id: "cabbage-bukit-embun", farm: "Kebun Bukit Embun", crop: "cabbage", quantity: 120, unit: "kg", price: 3.2, district: "cameron-highlands", picked: 1, pickup: "Collect at the packing shed, 7 am to 3 pm." },
  { id: "pumpkin-mak-teh", farm: "Ladang Mak Teh", crop: "pumpkin", quantity: 60, unit: "kg", price: 2.8, district: "perlis", picked: 5, pickup: "Collect at the farm. Whole pumpkins only." },
  { id: "cucumber-baling", farm: "Kebun Lembah Hijau", crop: "cucumber", quantity: 40, unit: "kg", price: 2.6, district: "baling", picked: 1, pickup: "Collect at the farm gate in the morning." },
  { id: "okra-perai", farm: "Kebun Muthu", crop: "okra", quantity: 18, unit: "kg", price: 5.5, district: "seberang-perai-tengah", picked: 0, pickup: "Collect at the farm before noon." },
  { id: "corn-hilir-perak", farm: "Ladang Tepi Sungai", crop: "corn", quantity: 150, unit: "cob", price: 1.8, district: "hilir-perak", picked: 2, pickup: "Collect at the farm, or ask about the Sunday market." },
  { id: "chilli-alor-gajah", farm: "Kebun Nyonya Lim", crop: "chilli", variety: "Bird's eye", quantity: 8, unit: "kg", price: 12, district: "alor-gajah", picked: 1, pickup: "Collect at the house beside the farm. Message first." },
  { id: "durian-segamat", farm: "Dusun Pak Samad", crop: "durian", variety: "Kampung", quantity: 70, unit: "kg", price: 14, district: "segamat", picked: 0, pickup: "Collect at the orchard from 9 am. Fruit is gathered at dawn." },
  { id: "pineapple-kota-tinggi", farm: "Ladang Nanas Murni", crop: "pineapple", quantity: 90, unit: "piece", price: 4.5, district: "kota-tinggi", picked: 3, pickup: "Collect at the farm shop, closed on Fridays." },
  { id: "okra-kuantan", farm: "Kebun Angin Timur", crop: "okra", quantity: 25, unit: "kg", price: 4.8, district: "kuantan", picked: 1, pickup: "Collect at the farm, 8 am to 11 am." },
  { id: "cucumber-besut", farm: "Kebun Kak Yah", crop: "cucumber", quantity: 35, unit: "kg", price: 2.4, district: "besut", picked: 2, pickup: "Collect at the farm gate, mornings only." },
  { id: "brinjal-kuala-krai", farm: "Kebun Tok Wan", crop: "brinjal", quantity: 22, unit: "kg", price: 3.6, district: "kuala-krai", picked: 4, pickup: "Collect at the farm. The road is narrow, small vehicles only." },
  { id: "banana-kota-belud", farm: "Kebun Kinabalu View", crop: "banana", variety: "Mas", quantity: 45, unit: "kg", price: 4.2, district: "kota-belud", picked: 2, pickup: "Collect at the farm, or at the weekly tamu." },
  { id: "kangkung-sibu", farm: "Kebun Rajang", crop: "kangkung", quantity: 60, unit: "bunch", price: 1.8, district: "sibu", picked: 0, pickup: "Collect at the farm jetty before 9 am." },
  { id: "pineapple-kuching", farm: "Ladang Ah Moi", crop: "pineapple", quantity: 55, unit: "piece", price: 3.8, district: "kuching", picked: 4, pickup: "Collect at the roadside stall, 8 am to 6 pm." },
];

const demoSamples: Sample[] = [
  { id: "demo-pumpkin", farm: "Kebun Cik Labu", crop: "pumpkin", quantity: 40, unit: "kg", price: 3, district: "kota-bharu", picked: 4, pickup: "Collect at the farm, 8 am to 5 pm." },
  { id: "demo-cucumber", farm: "Kebun Cik Labu", crop: "cucumber", quantity: 25, unit: "kg", price: 2.5, district: "kota-bharu", picked: 5, pickup: "Collect at the farm before noon." },
];

export const demoFarmer: Farmer = {
  id: "demo-farmer",
  name: "Cik Labu",
  farmName: "Kebun Cik Labu",
  districtId: "kota-bharu",
  whatsapp: null,
  demo: true,
};

const toListing = (s: Sample, farmerId: string, today: string): Listing => ({
  id: s.id,
  farmerId,
  farmName: s.farm,
  crop: s.crop,
  variety: s.variety,
  quantity: s.quantity,
  unit: s.unit,
  pricePerUnit: s.price,
  districtId: s.district,
  pickupInfo: s.pickup,
  whatsapp: null,
  harvestedOn: addDays(today, -s.picked),
  active: true,
  createdAt: `${addDays(today, -s.picked)}T01:00:00.000Z`,
  sample: true,
});

export const sampleListings = (today: string): Listing[] => samples.map((s) => toListing(s, `sample-${s.id}`, today));

export const demoListings = (today: string): Listing[] => demoSamples.map((s) => toListing(s, demoFarmer.id, today));

/** The first sample listing (Ladang Pak Hamid's tomatoes). The tour's listing chapter opens it. */
export const FIRST_SAMPLE_ID = samples[0].id;

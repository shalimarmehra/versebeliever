import MomentsReader from "@/components/reader/MomentsReader";

export const metadata = {
  title: "Scripture Moments — VerseBeliever",
  description:
    "Continuously scroll through shuffled, factual World English Bible verses in a calm vertical Moments stream.",
};

export default function MomentsPage() {
  return <MomentsReader />;
}

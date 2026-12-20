import { OccasionPage, occasionMetadata } from "@/components/site/occasion-page";

export const generateMetadata = () => occasionMetadata("holiday");

export default function Page() {
  return <OccasionPage id="holiday" />;
}

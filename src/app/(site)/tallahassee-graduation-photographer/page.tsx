import { OccasionPage, occasionMetadata } from "@/components/site/occasion-page";

export const generateMetadata = () => occasionMetadata("graduation");

export default function Page() {
  return <OccasionPage id="graduation" />;
}

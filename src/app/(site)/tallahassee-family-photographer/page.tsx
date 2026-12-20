import { OccasionPage, occasionMetadata } from "@/components/site/occasion-page";

export const generateMetadata = () => occasionMetadata("family");

export default function Page() {
  return <OccasionPage id="family" />;
}

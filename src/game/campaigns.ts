// The eight planned campaigns. A campaign becomes playable when a validated content package for
// its syllabus exists under content/; until then it is shown as not yet built.
export interface CampaignInfo {
  syllabus: string;
  certification: string;
  name: string;
  version: string;
  roadmapPhase: number;
}

export const CAMPAIGNS: CampaignInfo[] = [
  { syllabus: "ctfl", certification: "CTFL · Foundation Level", name: "Realm of Foundations", version: "4.0.1", roadmapPhase: 1 },
  { syllabus: "ct-ai", certification: "CT-AI · AI Testing", name: "Arcane Intelligence", version: "2.0", roadmapPhase: 3 },
  { syllabus: "ctal-tae", certification: "CTAL-TAE · Test Automation Engineering", name: "Automation Forge", version: "2.0", roadmapPhase: 3 },
  { syllabus: "ct-genai", certification: "CT-GenAI · Testing with Generative AI", name: "Guild of the Construct", version: "1.1", roadmapPhase: 3 },
  { syllabus: "ctal-tm", certification: "CTAL-TM · Test Management", name: "Citadel of Strategy", version: "3.0", roadmapPhase: 4 },
  { syllabus: "ct-qdo", certification: "CT-QDO · Quality in DevOps", name: "Realm of Deployment", version: "1.0", roadmapPhase: 4 },
  { syllabus: "ct-tas", certification: "CT-TAS · Test Automation Strategy", name: "Council of Innovation", version: "1.0", roadmapPhase: 4 },
  { syllabus: "ct-mat", certification: "CT-MAT · Mobile Application Testing", name: "Mobile Frontier", version: "1.0 (2019)", roadmapPhase: 4 },
];

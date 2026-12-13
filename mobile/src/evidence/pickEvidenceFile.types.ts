export type PickedEvidenceFile = {
  name: string;
  mimeType: string;
  uri: string;
  size?: number;
};

export type PickEvidenceFileResult = PickedEvidenceFile | "canceled";
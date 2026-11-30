export interface PackageResource {
  id: string;
  src: string;
  bytes: number;
  sha256: string;
}

export interface ContentPackage {
  id: string;
  title: string;
  version: string;
  bytes: number;
  resources: PackageResource[];
}

export type DocumentEntry = {
  id: string;
  filename: string;
  standardNo: string;
  title: string;
  year: string;
  status: string;
  size: number;
};

/** 由文件名生成稳定的 URL 标识，例如 GBT+35249-2017.pdf → gbt-35249-2017。 */
export function documentIdFromFilename(filename: string): string {
  return filename
    .replace(/\.pdf$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

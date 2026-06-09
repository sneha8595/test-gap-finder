export interface FileTestStatus {
    sourceFile: string;
    testFileFound: string | null;
    hasTest: boolean;
}
export interface GapReport {
    files: FileTestStatus[];
    gapScore: number;
}
export declare function findTestGap(repoPath: string, files: string[]): GapReport;

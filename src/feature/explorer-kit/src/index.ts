export {
  FileType,
  type FileTypeProps,
  getFileType,
  getFileTypeCategory,
} from "@timestate/packages-ui/components/file-type";

export {
  ExplorerFileIcon,
  type ExplorerFileIconProps,
  resolveExplorerFileType,
} from "./components/explorer-file-icon.js";
export {
  type ExplorerFolderBranch,
  type ExplorerLabels,
  ExplorerLayout,
  type ExplorerProps,
  type ExplorerView,
} from "./components/explorer-layout.js";
export {
  type ExplorerPerspective,
  ExplorerPerspectives,
  ExplorerTagPerspectives,
  explorerPerspectives,
} from "./components/explorer-perspectives.js";
export { type ExplorerSortLabels, ExplorerSortMenu } from "./components/explorer-sort-menu.js";
export * from "./store/index.js";
export * from "./utils/folder-history.js";
export * from "./utils/folder-topology.js";
export * from "./views/index.js";

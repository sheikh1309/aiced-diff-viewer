export interface DiffChange {
  id: string;
  change_type: 'replace' | 'replace_range' | 'insert_after' | 'create_file';
  line_number: number;
  old_content: string | null;
  new_content: string;
  applied: boolean;
  reason: string;
}

export interface DiffFile {
  file_path: string;
  changes: DiffChange[];
  original_content: string;
  preview_content: string;
  file_type: string;
}

export interface DiffSession {
  id: string;
  repository_name: string;
  repository_path: string;
  files: DiffFile[];
  applied_changes: string[];
  status: string;
}
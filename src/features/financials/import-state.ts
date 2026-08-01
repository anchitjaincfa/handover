export interface PnlImportState {
  status: 'idle' | 'success' | 'error';
  message: string;
  importedRows: number;
}

export const INITIAL_PNL_IMPORT_STATE: PnlImportState = {
  status: 'idle',
  message: '',
  importedRows: 0,
};

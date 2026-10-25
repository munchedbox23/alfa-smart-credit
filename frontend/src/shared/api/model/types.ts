export interface IApiFieldError {
  field: string;
  code: string;
  message: string;
}

export interface IApiErrorBody {
  code?: string;
  message?: string;
  request_id?: string;
  field_errors?: IApiFieldError[];
}

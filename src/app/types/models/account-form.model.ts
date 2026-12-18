import { FormControl } from '@angular/forms';

export interface AccountForm {
  username: FormControl;
  password: FormControl;
  passwordConfirm: FormControl;
}

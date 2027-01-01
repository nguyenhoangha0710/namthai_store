import { Injectable } from '@nestjs/common';
import { ContractErrors } from '../../../http/contract-errors';

@Injectable()
export class ReportErrors extends ContractErrors {
  protected ownError(): undefined {
    return undefined;
  }
}

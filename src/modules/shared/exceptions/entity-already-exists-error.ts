import { ApplicationError } from "./application-error";

export class EntityAlreadyExistsError extends ApplicationError {
  constructor(message = "Entity already exists.") {
    super(message);
  }
}

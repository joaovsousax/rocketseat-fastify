import type { ListVideosUseCase } from "../../../application/list-videos-use-case";

type ListVideosHandlerDeps = {
  listVideosUseCase: ListVideosUseCase;
};

export class ListVideosHandler {
  private readonly listVideosUseCase: ListVideosUseCase;

  constructor({ listVideosUseCase }: ListVideosHandlerDeps) {
    this.listVideosUseCase = listVideosUseCase;
  }

  async handle() {
    return this.listVideosUseCase.execute();
  }
}

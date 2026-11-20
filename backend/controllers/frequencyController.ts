import type { Context } from "hono";

import {
  FrequencyService,
  frequencyService,
} from "../services/frequencyService.ts";

export class FrequencyController {
  private readonly service: FrequencyService;

  public constructor(service: FrequencyService = frequencyService) {
    this.service = service;
  }

  public readonly listFrequencies = (c: Context) => {
    const collection = c.req.query("collection") || "all";
    return c.json(this.service.getRemoteFrequencies(new Date(), collection));
  };
}

export const frequencyController = new FrequencyController();
export const listFrequencies = frequencyController.listFrequencies;

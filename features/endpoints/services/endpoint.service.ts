import { prisma } from '@/lib/prisma';

import type { CreateEndpointInput } from '@/features/endpoints/schemas/create-endpoint.schema';
import type { UpdateEndpointInput } from '@/features/endpoints/schemas/update-endpoint.schema';

export const createEndpoint = async (input: CreateEndpointInput) => {
  return prisma.endpoint.create({ data: input });
};

export const findEndpointById = async (id: string) => {
  return prisma.endpoint.findUnique({ where: { id } });
};

export const findEndpointBySlug = async (slug: string) => {
  return prisma.endpoint.findUnique({ where: { slug } });
};

export const listEndpoints = async () => {
  return prisma.endpoint.findMany({
    orderBy: { createdAt: 'desc' },
  });
};

export const updateEndpoint = async (input: UpdateEndpointInput) => {
  const { id, ...data } = input;

  return prisma.endpoint.update({
    where: { id },
    data,
  });
};

export const deleteEndpoint = async (id: string) => {
  return prisma.endpoint.delete({ where: { id } });
};

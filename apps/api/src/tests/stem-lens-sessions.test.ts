import { beforeEach, describe, expect, it, vi } from 'vitest';

const { findManyMock, findUniqueMock } = vi.hoisted(() => ({
  findManyMock: vi.fn(),
  findUniqueMock: vi.fn(),
}));

vi.mock('../shared/database/prisma', () => ({
  prisma: {
    stemLensSession: {
      findMany: findManyMock,
      findUnique: findUniqueMock,
    },
  },
}));

import { stemLensService } from '../modules/stem-lens/stem-lens.service';

describe('StemLensService session loading', () => {
  beforeEach(() => {
    findManyMock.mockReset();
    findUniqueMock.mockReset();
  });

  it('queries active sessions without include and returns empty messages arrays', async () => {
    const createdAt = new Date('2026-11-30T10:00:00.000Z');
    const updatedAt = new Date('2026-11-30T12:00:00.000Z');
    findManyMock.mockResolvedValue([
      {
        id: 'session-1',
        userId: 'student-asha',
        title: 'Leaf Venation Study',
        isArchived: false,
        createdAt,
        updatedAt,
      },
      {
        id: 'session-2',
        userId: 'student-asha',
        title: 'Pulley Mechanics',
        isArchived: false,
        createdAt,
        updatedAt,
      },
    ]);

    const result = await stemLensService.getSessions('student-asha');

    expect(findManyMock).toHaveBeenCalledTimes(1);
    const [queryArgs] = findManyMock.mock.calls[0] as [Record<string, unknown>];
    expect(queryArgs).toEqual({
      where: {
        userId: 'student-asha',
        isArchived: false,
      },
      orderBy: { updatedAt: 'desc' },
    });
    expect(queryArgs).not.toHaveProperty('include');

    expect(result).toEqual([
      {
        id: 'session-1',
        userId: 'student-asha',
        title: 'Leaf Venation Study',
        isArchived: false,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
        messages: [],
      },
      {
        id: 'session-2',
        userId: 'student-asha',
        title: 'Pulley Mechanics',
        isArchived: false,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
        messages: [],
      },
    ]);
  });

  it('defaults userId to student-robin when omitted', async () => {
    findManyMock.mockResolvedValue([]);

    const result = await stemLensService.getSessions();

    expect(findManyMock).toHaveBeenCalledWith({
      where: {
        userId: 'student-robin',
        isArchived: false,
      },
      orderBy: { updatedAt: 'desc' },
    });
    expect(result).toEqual([]);
  });

  it('still loads full message history in getSessionById', async () => {
    const createdAt = new Date('2026-11-30T10:00:00.000Z');
    const updatedAt = new Date('2026-11-30T12:00:00.000Z');
    const msgCreatedAt = new Date('2026-11-30T10:05:00.000Z');
    findUniqueMock.mockResolvedValue({
      id: 'session-1',
      userId: 'student-robin',
      title: 'Leaf Venation Study',
      isArchived: false,
      createdAt,
      updatedAt,
      messages: [
        {
          id: 'msg-1',
          sessionId: 'session-1',
          role: 'user',
          content: 'Explain these leaf veins',
          imageUrl: 'data:image/jpeg;base64,abc123',
          generatedImageUrl: null,
          model: null,
          tokensUsed: null,
          createdAt: msgCreatedAt,
        },
      ],
    });

    const result = await stemLensService.getSessionById('session-1');

    expect(findUniqueMock).toHaveBeenCalledWith({
      where: { id: 'session-1' },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    expect(result?.messages).toEqual([
      {
        id: 'msg-1',
        sessionId: 'session-1',
        role: 'user',
        content: 'Explain these leaf veins',
        imageUrl: 'data:image/jpeg;base64,abc123',
        generatedImageUrl: null,
        model: null,
        tokensUsed: null,
        createdAt: msgCreatedAt.toISOString(),
      },
    ]);
  });
});

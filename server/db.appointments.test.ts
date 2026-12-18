import { describe, expect, it, vi, beforeEach } from 'vitest';

// Use vi.stubEnv to mock environment variables before modules are resolved
vi.stubEnv("JWT_SECRET", "super_secret_test_key_for_testing");
vi.stubEnv("DATABASE_URL", "postgres://test:test@localhost:5432/test");

// For absolute safety regarding ES modules hoisting, we use vi.mock on the env module
vi.mock('./_core/env', () => {
  return {
    ENV: {
      databaseUrl: "postgres://test:test@localhost:5432/test",
      jwtSecret: "super_secret_test_key_for_testing"
    }
  };
});

import { checkAppointmentAvailability } from './db';

// Create mock chain for drizzle queries
const mockLimit = vi.fn();
const mockWhere = vi.fn(() => ({ limit: mockLimit }));
const mockFrom = vi.fn(() => ({ where: mockWhere }));
const mockSelect = vi.fn(() => ({ from: mockFrom }));

// Mock drizzle
vi.mock('drizzle-orm/postgres-js', () => {
  return {
    drizzle: vi.fn(() => ({
      select: mockSelect,
    })),
  };
});

describe('checkAppointmentAvailability', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return true if no appointments exist for the given date (available)', async () => {
    // Return empty array meaning no appointments found
    mockLimit.mockResolvedValue([]);

    const date = new Date('2023-01-01T10:00:00Z');
    const isAvailable = await checkAppointmentAvailability(date);

    expect(isAvailable).toBe(true);
    expect(mockSelect).toHaveBeenCalled();
    expect(mockFrom).toHaveBeenCalled();
    expect(mockWhere).toHaveBeenCalled();
    expect(mockLimit).toHaveBeenCalledWith(1);
  });

  it('should return false if an appointment already exists for the given date (unavailable)', async () => {
    // Return array with one item meaning appointment exists
    mockLimit.mockResolvedValue([{ id: 1, appointmentDate: new Date('2023-01-01T10:00:00Z') }]);

    const date = new Date('2023-01-01T10:00:00Z');
    const isAvailable = await checkAppointmentAvailability(date);

    expect(isAvailable).toBe(false);
    expect(mockLimit).toHaveBeenCalledWith(1);
  });

  it('should propagate errors if the database query fails', async () => {
    const dbError = new Error('Database connection failed');
    mockLimit.mockRejectedValue(dbError);

    const date = new Date('2023-01-01T10:00:00Z');

    await expect(checkAppointmentAvailability(date)).rejects.toThrow('Database connection failed');
  });
});

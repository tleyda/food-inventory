import { renderHook, waitFor } from '@testing-library/react';
import { useUnits } from './useUnits';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { onSnapshot, collection, query, orderBy } from 'firebase/firestore';

// Mock firebase/firestore
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  onSnapshot: vi.fn(),
  query: vi.fn(),
  orderBy: vi.fn(),
}));

// Mock the db export from ../firebase
vi.mock('../firebase', () => ({
  db: {},
}));

describe('useUnits', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch units, map them, and update state', async () => {
    const mockUnits = [
      { id: '1', label: 'Pieces', system: 'metric', dimension: 'count', magnitude: 1 },
      { id: '2', label: 'Kilograms', system: 'metric', dimension: 'mass', magnitude: 1000 },
    ];

    (onSnapshot as any).mockImplementation((_: any, callback: any) => {
      callback({
        docs: mockUnits.map(unit => ({
          id: unit.id,
          data: () => ({ 
            label: unit.label, 
            system: unit.system, 
            dimension: unit.dimension, 
            magnitude: unit.magnitude 
          }),
        })),
      });
      return vi.fn(); // Unsubscribe function
    });

    const { result } = renderHook(() => useUnits());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.units).toHaveLength(2);
    expect(result.current.units[0]).toEqual(mockUnits[0]);
    expect(result.current.units[1]).toEqual(mockUnits[1]);
  });

  it('should apply the correct ordering to the query', () => {
    renderHook(() => useUnits());

    expect(collection).toHaveBeenCalledWith(expect.anything(), 'units');
    expect(orderBy).toHaveBeenCalledWith('system');
    expect(orderBy).toHaveBeenCalledWith('dimension');
    expect(orderBy).toHaveBeenCalledWith('magnitude');
    expect(query).toHaveBeenCalled();
  });

  it('should handle errors during fetching', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    (onSnapshot as any).mockImplementation((_: any, __: any, errorCallback: any) => {
      errorCallback(new Error('Firestore error'));
      return vi.fn();
    });

    const { result } = renderHook(() => useUnits());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.units).toHaveLength(0);
    expect(consoleSpy).toHaveBeenCalledWith('Error fetching units:', expect.any(Error));
    
    consoleSpy.mockRestore();
  });
});

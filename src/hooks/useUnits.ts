import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import type { Unit } from '../types';

export function useUnits() {
    const [units, setUnits] = useState<Unit[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const q = query(
            collection(db, 'units'), 
            orderBy('system'),
            orderBy('dimension'),
            orderBy('magnitude')
        );
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const unitsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Unit[];
            setUnits(unitsData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching units:", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    return { units, loading };
}

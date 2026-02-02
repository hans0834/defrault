import { useState, useEffect, useCallback, useRef } from 'react';
import { getCurrentEntry, startTimer as apiStartTimer, stopTimer as apiStopTimer } from '../api';

export function useTimer() {
  const [currentEntry, setCurrentEntry] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const intervalRef = useRef(null);

  // Fetch current running entry on mount
  useEffect(() => {
    fetchCurrentEntry();
  }, []);

  // Update elapsed time every second when timer is running
  useEffect(() => {
    if (currentEntry?.is_running) {
      const startTime = new Date(currentEntry.start_time).getTime();

      const updateElapsed = () => {
        const now = Date.now();
        setElapsedSeconds(Math.floor((now - startTime) / 1000));
      };

      updateElapsed();
      intervalRef.current = setInterval(updateElapsed, 1000);

      return () => clearInterval(intervalRef.current);
    } else {
      setElapsedSeconds(0);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
  }, [currentEntry]);

  const fetchCurrentEntry = useCallback(async () => {
    try {
      setIsLoading(true);
      const entry = await getCurrentEntry();
      setCurrentEntry(entry);
    } catch (error) {
      console.error('Failed to fetch current entry:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const startTimer = useCallback(async (data = {}) => {
    try {
      const entry = await apiStartTimer(data);
      setCurrentEntry(entry);
      return entry;
    } catch (error) {
      console.error('Failed to start timer:', error);
      throw error;
    }
  }, []);

  const stopTimer = useCallback(async () => {
    try {
      const entry = await apiStopTimer();
      setCurrentEntry(null);
      setElapsedSeconds(0);
      return entry;
    } catch (error) {
      console.error('Failed to stop timer:', error);
      throw error;
    }
  }, []);

  const updateCurrentEntry = useCallback((updates) => {
    setCurrentEntry(prev => prev ? { ...prev, ...updates } : null);
  }, []);

  return {
    currentEntry,
    elapsedSeconds,
    isRunning: currentEntry?.is_running ?? false,
    isLoading,
    startTimer,
    stopTimer,
    fetchCurrentEntry,
    updateCurrentEntry,
  };
}

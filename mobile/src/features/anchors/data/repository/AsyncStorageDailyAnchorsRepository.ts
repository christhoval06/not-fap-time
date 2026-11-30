import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { DailyAnchorLog } from '@features/anchors/domain/entities/DailyAnchors';
import { DailyAnchorsRepository } from '@features/anchors/domain/repository/DailyAnchorsRepository';
import { anchorsModelFromJson, logFromModel, withLog } from '../models/DailyAnchorsModel';

const DAILY_ANCHORS_KEY = '@notfap/daily_anchors';

/** Keeps anchor history on device only; it never leaves the phone. */
export class AsyncStorageDailyAnchorsRepository implements DailyAnchorsRepository {
  async getLog(dateKey: string): Promise<Result<DailyAnchorLog>> {
    try {
      const model = anchorsModelFromJson(await AsyncStorage.getItem(DAILY_ANCHORS_KEY));
      return ok(logFromModel(model, dateKey));
    } catch (e) {
      return err(new AppError('UNKNOWN_ERROR', 'Could not read daily anchors', e));
    }
  }

  async saveLog(log: DailyAnchorLog): Promise<Result<DailyAnchorLog>> {
    try {
      const model = anchorsModelFromJson(await AsyncStorage.getItem(DAILY_ANCHORS_KEY));
      await AsyncStorage.setItem(DAILY_ANCHORS_KEY, JSON.stringify(withLog(model, log)));
      return ok(log);
    } catch (e) {
      return err(new AppError('UNKNOWN_ERROR', 'Could not save daily anchors', e));
    }
  }
}

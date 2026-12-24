// Snowball Fight (solo) is a snow sandbox with no turns or score, so the engine only says it's running.
// The snow itself lives in snow.html and saves on the phone.
import { BaseGameEngine } from '../../js/engine-base.js';

export default class SnowballFightEngine extends BaseGameEngine {
  onInit() { this.state = { phase: 'lobby' }; }
  onGameStart() { super.onGameStart(); this.state.phase = 'play'; this.sync(); }
}

import modelOrbisSignet from '../assets/images/model_orbis_signet_1797920725429.jpg';
import modelVeraCuff from '../assets/images/model_vera_cuff_1797920774959.jpg';
import modelMiraLine from '../assets/images/model_mira_line_1797920720982.jpg';
import modelLyraHoops from '../assets/images/model_lyra_hoops_1797920722028.jpg';
import modelSolisPendant from '../assets/images/model_solis_pendant_1797920730146.jpg';
import modelNoaChain from '../assets/images/model_noa_chain_1797920725448.jpg';
import modelRheaWave from '../assets/images/model_rhea_wave_1797930695639.jpg';
import modelAsterStone from '../assets/images/model_aster_stone_1797930696827.jpg';

export const PRODUCT_MODEL_IMAGES: Record<string, string> = {
  'orbis-signet': modelOrbisSignet,
  'vera-cuff': modelVeraCuff,
  'mira-line': modelMiraLine,
  'lyra-hoops': modelLyraHoops,
  'solis-pendant': modelSolisPendant,
  'noa-chain': modelNoaChain,
  'rhea-wave': modelRheaWave,
  'aster-stone': modelAsterStone,
};

export function getProductModelImage(productId: string): string | undefined {
  return PRODUCT_MODEL_IMAGES[productId];
}

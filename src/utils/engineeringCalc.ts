import type { CmvRecipe, ExamAttempt, PersonalProfile } from '../types/platform';

/**
 * RC Aircraft aerodynamic & propulsion calculator
 */
export function calcRcPlaneSpecs(input: {
  wingspanCm: number;
  rootChordCm: number;
  tipChordCm: number;
  weightGrams: number;
  batteryCellsS: number; // e.g., 3S
  motorKv: number;
  propEfficiency?: number;
  tailArmCm: number;
  tailAngleDeg?: number;
}) {
  const bM = input.wingspanCm / 100;
  const crM = input.rootChordCm / 100;
  const ctM = input.tipChordCm / 100;
  const taper = crM > 0 ? ctM / crM : 1;
  // Area S (m² & dm²)
  const wingAreaM2 = ((crM + ctM) / 2) * bM;
  const wingAreaDm2 = wingAreaM2 * 100;
  // Mean Aerodynamic Chord (MAC) in cm
  const macCm = (2 / 3) * input.rootChordCm * ((1 + taper + taper * taper) / (1 + taper));
  // Center of Gravity at 25% MAC
  const cg25Cm = macCm * 0.25;
  // Wing Loading W/S (g/dm²)
  const wingLoadingGdm2 = wingAreaDm2 > 0 ? input.weightGrams / wingAreaDm2 : 0;
  // Aspect Ratio AR
  const aspectRatio = wingAreaM2 > 0 ? (bM * bM) / wingAreaM2 : 0;
  // Recommended Power (trainer ~150 W/kg, sport ~220 W/kg)
  const weightKg = input.weightGrams / 1000;
  const recommendedWatts = Math.round(weightKg * 185);
  const nominalVoltage = input.batteryCellsS * 3.7;
  const estCurrentA = nominalVoltage > 0 ? recommendedWatts / nominalVoltage : 0;
  const recommendedEscA = Math.ceil((estCurrentA * 1.3) / 5) * 5;
  const maxRpm = Math.round(nominalVoltage * input.motorKv * (input.propEfficiency ?? 0.85));
  // Tail 60/30 rule check (tail arm typically 2.5 to 3.5x MAC)
  const tailArmRatio = macCm > 0 ? input.tailArmCm / macCm : 0;
  const tailRuleOk = tailArmRatio >= 2.2 && tailArmRatio <= 3.8;

  return {
    wingAreaM2: Math.round(wingAreaM2 * 1000) / 1000,
    wingAreaDm2: Math.round(wingAreaDm2 * 10) / 10,
    macCm: Math.round(macCm * 100) / 100,
    cg25Cm: Math.round(cg25Cm * 100) / 100,
    wingLoadingGdm2: Math.round(wingLoadingGdm2 * 10) / 10,
    aspectRatio: Math.round(aspectRatio * 100) / 100,
    recommendedWatts,
    recommendedEscA,
    maxRpm,
    tailArmRatio: Math.round(tailArmRatio * 100) / 100,
    tailRuleOk,
  };
}

/**
 * Motorcycle geometry calculator (rake, trail, anti-squat, sag)
 */
export function calcMotoGeometry(input: {
  rakeDeg: number;
  tireRadiusMm: number;
  forkOffsetMm: number;
  wheelbaseMm: number;
  frontSuspensionTravelMm: number;
  frontWeightPct: number;
}) {
  const rakeRad = (input.rakeDeg * Math.PI) / 180;
  const trailMm = (input.tireRadiusMm * Math.sin(rakeRad) - input.forkOffsetMm) / Math.cos(rakeRad);
  const targetSagMm = input.frontSuspensionTravelMm * 0.3; // 30% sag rule
  const rakeOk = input.rakeDeg >= 23 && input.rakeDeg <= 25;
  const trailOk = trailMm >= 90 && trailMm <= 105;
  const balanceOk = input.frontWeightPct >= 48 && input.frontWeightPct <= 52;
  return {
    trailMm: Math.round(trailMm * 10) / 10,
    targetSagMm: Math.round(targetSagMm * 10) / 10,
    rakeOk,
    trailOk,
    balanceOk,
  };
}

/**
 * Rocket (Mojave Sphinx / Half Cat Rocketry reference) calculator
 */
export function calcRocketSpecs(input: {
  diameterIn: number;
  lengthIn: number;
  ofRatio: number; // default 2.1
  totalImpulseNs: number; // default 5000
  thrustLbf: number; // default 250
  cgFromNoseIn: number;
  cpFromNoseIn: number;
  meopPsi: number;
}) {
  const thrustN = input.thrustLbf * 4.44822;
  const burnTimeS = thrustN > 0 ? input.totalImpulseNs / thrustN : 0;
  const stabilityCalibers = input.diameterIn > 0 ? (input.cpFromNoseIn - input.cgFromNoseIn) / input.diameterIn : 0;
  const stabilityOk = stabilityCalibers >= 1.5 && stabilityCalibers <= 2.5;
  const hydroTestPsi = Math.round(input.meopPsi * 1.5);
  const ispEstS = 195; // N2O/Ethanol typical amateur liquid
  const totalPropKg = input.totalImpulseNs / (ispEstS * 9.81);
  const oxidizerKg = (totalPropKg * input.ofRatio) / (1 + input.ofRatio);
  const fuelKg = totalPropKg - oxidizerKg;
  return {
    thrustN: Math.round(thrustN),
    burnTimeS: Math.round(burnTimeS * 100) / 100,
    stabilityCalibers: Math.round(stabilityCalibers * 100) / 100,
    stabilityOk,
    hydroTestPsi,
    oxidizerKg: Math.round(oxidizerKg * 100) / 100,
    fuelKg: Math.round(fuelKg * 100) / 100,
  };
}

/**
 * CubeSat 1U/3U Link, Mass & Power budget helper
 */
export function calcCubeSatBudgets(input: {
  unitsU: 1 | 3;
  subsystemMassesG: number[];
  solarGenW: number;
  avgLoadW: number;
  txPowerDbm: number;
  antennaGainDb: number;
  pathLossDb: number;
  rxSensitivityDbm: number;
}) {
  const maxMassG = input.unitsU === 1 ? 1330 : 4000;
  const totalMassG = input.subsystemMassesG.reduce((a, b) => a + b, 0);
  const massMarginPct = Math.round(((maxMassG - totalMassG) / maxMassG) * 1000) / 10;
  const powerMarginW = Math.round((input.solarGenW - input.avgLoadW) * 100) / 100;
  const rxPowerDbm = input.txPowerDbm + input.antennaGainDb - input.pathLossDb;
  const linkMarginDb = Math.round((rxPowerDbm - input.rxSensitivityDbm) * 10) / 10;
  return {
    maxMassG,
    totalMassG,
    massMarginPct,
    massOk: totalMassG <= maxMassG,
    powerMarginW,
    powerOk: powerMarginW >= 0,
    linkMarginDb,
    linkOk: linkMarginDb >= 3,
  };
}

/**
 * Mifflin-St Jeor GET (Gasto Energético Total) & Macros calculator
 */
export function calcMifflinGet(profile: Pick<PersonalProfile, 'sex' | 'age' | 'weightKg' | 'heightCm' | 'activityFactor' | 'proteinPct' | 'carbsPct' | 'fatPct'>) {
  const bmr =
    10 * profile.weightKg +
    6.25 * profile.heightCm -
    5 * profile.age +
    (profile.sex === 'M' ? 5 : -161);
  const getKcal = Math.round(bmr * profile.activityFactor);
  const proteinG = Math.round((getKcal * (profile.proteinPct / 100)) / 4);
  const carbsG = Math.round((getKcal * (profile.carbsPct / 100)) / 4);
  const fatG = Math.round((getKcal * (profile.fatPct / 100)) / 9);
  return { bmr: Math.round(bmr), getKcal, proteinG, carbsG, fatG };
}

/**
 * Restaurant CMV (Custo de Mercadoria Vendida) calculator
 */
export function calcCmvRecipe(recipe: CmvRecipe) {
  const totalCost = recipe.ingredients.reduce((sum, ing) => {
    const effectiveKg = (ing.grossWeightG * ing.correctionFactor) / 1000;
    return sum + effectiveKg * ing.unitPricePerKg;
  }, 0);
  const costPerPortion = recipe.portions > 0 ? totalCost / recipe.portions : totalCost;
  const cmvPct = recipe.salePrice > 0 ? (costPerPortion / recipe.salePrice) * 100 : 0;
  const suggestedPrice30 = costPerPortion / 0.3;
  return {
    totalCost: Math.round(totalCost * 100) / 100,
    costPerPortion: Math.round(costPerPortion * 100) / 100,
    cmvPct: Math.round(cmvPct * 10) / 10,
    exceedsAlert: cmvPct > 35,
    suggestedPrice30: Math.round(suggestedPrice30 * 100) / 100,
  };
}

/**
 * Exam attempt net score (supporting Cebraspe 1 wrong cancels 1 right)
 */
export function calcExamScore(attempt: Pick<ExamAttempt, 'totalQuestions' | 'correctCount' | 'wrongCount' | 'cebraspePenalty'>) {
  const netScore = attempt.cebraspePenalty
    ? Math.max(0, attempt.correctCount - attempt.wrongCount)
    : attempt.correctCount;
  const pct = attempt.totalQuestions > 0 ? Math.round((netScore / attempt.totalQuestions) * 1000) / 10 : 0;
  return { netScore, pct };
}

export interface AnatomyControl {
  id: string;
  name: string;
  type: 'slider' | 'toggle' | 'trigger';
  min?: number;
  max?: number;
  step?: number;
  default: number | boolean;
  unit?: string;
  label?: string;
}

export interface AnatomyMachinePreset {
  id: string;
  title: string;
  discipline:
    | 'Renewable Energy'
    | 'Simple Machines'
    | 'Physics & Thermodynamics'
    | 'Electricity & Circuits';
  curriculumStandard: 'Primary & JSS Science' | 'WAEC / JAMB' | 'Cambridge IGCSE & Primary';
  metaphor: string;
  abstractConcept: string;
  summary: string;
  controls: AnatomyControl[];
  explanation: {
    physicalMechanism: string;
    everydayScience: string;
    examApplication: string;
  };
  drawMachine: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    t: number,
    state: Record<string, number | boolean>
  ) => void;
}

export const ANATOMY_PRESETS: AnatomyMachinePreset[] = [
  // 1. HYDROELECTRIC WATER WHEEL & TURBINE
  {
    id: 'hydro-water-wheel',
    title: 'Hydroelectric Water Wheel & Dynamo',
    discipline: 'Renewable Energy',
    curriculumStandard: 'Primary & JSS Science',
    metaphor: 'Stored reservoir water turns a paddle wheel, spinning a copper dynamo to light a schoolroom lamp.',
    abstractConcept: 'Energy Transformation: Gravitational Potential Energy → Kinetic Energy → Electrical Energy.',
    summary:
      'Open the dam sluice gate and watch falling water spin the turbine blades. Higher water pressure generates cleaner electrical power for the lamp!',
    controls: [
      { id: 'flowRate', name: 'Water Flow Speed', type: 'slider', min: 1, max: 10, step: 1, default: 5, unit: 'L/s' },
      { id: 'sluiceSurge', name: 'Open Sluice Gate Burst', type: 'trigger', default: false, label: 'Open Sluice Gate' },
      { id: 'damHeight', name: 'Reservoir Water Level', type: 'slider', min: 2, max: 10, step: 1, default: 6, unit: 'm' },
    ],
    explanation: {
      physicalMechanism:
        'Water held high in the reservoir stores gravitational potential energy. When it rushes down the chute and pushes against the brass paddles, the wheel spins a generator shaft.',
      everydayScience:
        'This is how real hydroelectric dams—like Kainji Dam and Hoover Dam—generate clean electricity for thousands of homes and schools.',
      examApplication:
        'Core Basic Science & JSS Physics topic: Conservation of Energy and Renewable Energy Sources.',
    },
    drawMachine: (ctx, width, height, t, state) => {
      const flow = Number(state.flowRate ?? 5);
      const head = Number(state.damHeight ?? 6);
      const burst = Boolean(state.sluiceSurge);
      const effectiveFlow = burst ? Math.min(10, flow + 4) : flow;

      ctx.fillStyle = '#060E1C';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('HYDROELECTRIC WATER TURBINE & LAMP', 30, 34);
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(`Water Head: ${head} m · Flow: ${effectiveFlow} L/s`, 30, 52);

      // Reservoir Tank (Left)
      const tankX = 48;
      const tankY = 90;
      const tankW = 115;
      const tankH = 190;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 3.5;
      ctx.fillRect(tankX, tankY, tankW, tankH);
      ctx.strokeRect(tankX, tankY, tankW, tankH);

      const waterFill = (head / 10) * (tankH - 12);
      ctx.fillStyle = '#0EA5E9';
      ctx.fillRect(tankX + 3, tankY + tankH - waterFill, tankW - 6, waterFill);

      // Chute & falling water droplets
      const wheelX = width * 0.45;
      const wheelY = height * 0.57;
      ctx.fillStyle = '#D97706';
      ctx.fillRect(tankX + tankW, 175, wheelX - (tankX + tankW) - 18, 16);
      ctx.strokeRect(tankX + tankW, 175, wheelX - (tankX + tankW) - 18, 16);

      ctx.fillStyle = '#38BDF8';
      const streamOffset = (t * effectiveFlow * 0.6) % 1;
      for (let i = 0; i < 6; i++) {
        const dropY = 192 + ((streamOffset + i / 6) % 1) * 70;
        ctx.beginPath();
        ctx.arc(wheelX - 18, dropY, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rotating Paddle Wheel
      const spinAngle = t * Math.PI * 2 * (effectiveFlow / 3);
      const radius = 64;
      ctx.save();
      ctx.translate(wheelX, wheelY);
      ctx.rotate(spinAngle);
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      for (let p = 0; p < 8; p++) {
        const a = (p * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
        ctx.stroke();
        ctx.fillStyle = '#F5C518';
        ctx.fillRect(Math.cos(a) * (radius - 10) - 6, Math.sin(a) * (radius - 10) - 6, 12, 12);
      }
      ctx.restore();

      // Dynamo & School Lamp (Middle Right)
      const lampX = wheelX + 125;
      const lampY = wheelY - 35;
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wheelX, wheelY);
      ctx.lineTo(lampX, wheelY);
      ctx.lineTo(lampX, lampY + 26);
      ctx.stroke();

      const watts = Math.round(effectiveFlow * head * 2.2);
      const glowAlpha = Math.min(1, watts / 180);
      ctx.fillStyle = `rgba(250, 204, 21, ${0.25 + glowAlpha * 0.75})`;
      ctx.beginPath();
      ctx.arc(lampX, lampY, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Clean Science Readout Box
      const hudX = width * 0.73;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 2.5;
      ctx.fillRect(hudX, 80, width * 0.23, 170);
      ctx.strokeRect(hudX, 80, width * 0.23, 170);

      ctx.fillStyle = '#060E1C';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('LAB OBSERVATION', hudX + 14, 105);
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#0284C7';
      ctx.fillText(`Water Level: ${head} meters`, hudX + 14, 134);
      ctx.fillStyle = '#D97706';
      ctx.fillText(`Turbine Speed: ${effectiveFlow * 12} RPM`, hudX + 14, 160);
      ctx.fillStyle = '#16A34A';
      ctx.fillText(`Power Output: ${watts} Watts`, hudX + 14, 186);
      ctx.fillStyle = watts >= 60 ? '#16A34A' : '#EA580C';
      ctx.fillText(watts >= 60 ? 'Lamp Status: Bright Glow' : 'Lamp Status: Dim Glow', hudX + 14, 216);
    },
  },

  // 2. COMPOUND PULLEY & GEAR LIFT
  {
    id: 'gear-pulley-lift',
    title: 'Compound Gear Train & Pulley Hoist',
    discipline: 'Simple Machines',
    curriculumStandard: 'Primary & JSS Science',
    metaphor: 'Small driving gear turns a larger drum wheel, lifting heavy classroom crates with far less effort.',
    abstractConcept: 'Mechanical Advantage = Load Weight ÷ Effort Force.',
    summary:
      'Turn the brass crank handle and change gear teeth ratio to discover how engineers lift heavy loads smoothly using simple machines.',
    controls: [
      { id: 'gearRatio', name: 'Gear Teeth Ratio', type: 'slider', min: 2, max: 6, step: 1, default: 3, unit: ':1' },
      { id: 'crankSpeed', name: 'Crank Turning Speed', type: 'slider', min: 1, max: 5, step: 1, default: 2, unit: 'x' },
    ],
    explanation: {
      physicalMechanism:
        'A small fast-spinning drive gear interlocks with a larger load gear. Each full turn of the small gear moves the big wheel gently with multiplied lifting force.',
      everydayScience:
        'Bicycles, tower cranes, elevators, and water-well pulleys all use gears and pulleys to multiply human strength.',
      examApplication:
        'Frequently tested in Common Entrance Science, Cambridge Primary Checkpoint, and JSS Basic Technology (Simple Machines).',
    },
    drawMachine: (ctx, width, height, t, state) => {
      const ratio = Number(state.gearRatio ?? 3);
      const speed = Number(state.crankSpeed ?? 2);

      ctx.fillStyle = '#060E1C';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('COMPOUND GEAR TRAIN & LOAD PULLEY', 30, 34);

      const drawGear = (cx: number, cy: number, r: number, teeth: number, angle: number, color: string) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.fillStyle = color;
        ctx.strokeStyle = '#060E1C';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        for (let i = 0; i < teeth; i++) {
          const a = (i * Math.PI * 2) / teeth;
          ctx.fillStyle = '#060E1C';
          ctx.fillRect(Math.cos(a) * (r - 2) - 4, Math.sin(a) * (r - 2) - 4, 8, 8);
        }
        ctx.restore();
      };

      const angle1 = t * Math.PI * 2 * speed;
      const angle2 = -angle1 / ratio;

      const g1x = width * 0.25;
      const g1y = height * 0.52;
      const g2x = g1x + 115;
      const g2y = g1y;

      drawGear(g1x, g1y, 40, 8, angle1, '#F5C518');
      drawGear(g2x, g2y, 68, 16, angle2, '#CBD5E1');

      // Hoist rope + lifting crate
      const liftY = 120 + (Math.sin(t * Math.PI * 2) * 0.5 + 0.5) * 90;
      const crateX = g2x + 115;
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(g2x, g2y - 68);
      ctx.lineTo(crateX, 90);
      ctx.lineTo(crateX, liftY);
      ctx.stroke();

      ctx.fillStyle = '#D97706';
      ctx.fillRect(crateX - 28, liftY, 56, 52);
      ctx.strokeRect(crateX - 28, liftY, 56, 52);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('120 N', crateX - 16, liftY + 30);

      const effortForce = Math.round(120 / ratio);

      // HUD
      const hudX = width * 0.73;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 2.5;
      ctx.fillRect(hudX, 80, width * 0.23, 170);
      ctx.strokeRect(hudX, 80, width * 0.23, 170);

      ctx.fillStyle = '#060E1C';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('MACHINE METRICS', hudX + 14, 105);
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#16A34A';
      ctx.fillText(`Advantage: ${ratio} : 1`, hudX + 14, 134);
      ctx.fillStyle = '#0284C7';
      ctx.fillText(`Crate Weight: 120 N`, hudX + 14, 160);
      ctx.fillStyle = '#D97706';
      ctx.fillText(`Your Effort: Only ${effortForce} N`, hudX + 14, 186);
      ctx.fillStyle = '#475569';
      ctx.fillText(`Speed Factor: ${speed}x`, hudX + 14, 216);
    },
  },

  // 3. HEAT ENGINE & STEAM PISTON (THERMODYNAMICS)
  {
    id: 'carnot-engine',
    title: 'Heat Engine & Steam Piston (Thermodynamics)',
    discipline: 'Physics & Thermodynamics',
    curriculumStandard: 'WAEC / JAMB',
    metaphor: 'A brass reciprocating piston with a heat burner, cooling chamber, and spinning flywheel.',
    abstractConcept: 'Converting Thermal Energy into Mechanical Motion (Efficiency = 1 − Tc / Th).',
    summary:
      'Watch heat energy expand gas inside a brass cylinder to push a piston rod and spin a heavy flywheel.',
    controls: [
      { id: 'tempHot', name: 'Hot Boiler Th (Kelvin)', type: 'slider', min: 400, max: 900, step: 50, default: 600, unit: 'K' },
      { id: 'tempCold', name: 'Cold Sink Tc (Kelvin)', type: 'slider', min: 200, max: 350, step: 25, default: 300, unit: 'K' },
    ],
    explanation: {
      physicalMechanism:
        'Gas inside the cylinder expands when warmed over the heat source, pushing the piston rod upward and spinning the wheel. Cooling resets the stroke for the next cycle.',
      everydayScience:
        'Power plants, steam locomotives, and car engines all rely on controlled heat expansion to move heavy parts.',
      examApplication:
        'Tested heavily in WAEC Physics Paper 2 (Thermodynamics & Heat Energy) and JAMB UTME Physics.',
    },
    drawMachine: (ctx, width, height, t, state) => {
      const centerX = width * 0.36;
      const centerY = height * 0.5;
      const cylW = 135;
      const cylH = 185;

      ctx.fillStyle = '#060E1C';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('HEAT ENGINE & STEAM CYLINDER', 30, 34);

      ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 4;
      ctx.fillRect(centerX - cylW / 2, centerY - cylH / 2, cylW, cylH);
      ctx.strokeRect(centerX - cylW / 2, centerY - cylH / 2, cylW, cylH);

      const stroke = (Math.sin(t * Math.PI * 2) + 1) * 0.5;
      const pistonY = centerY - cylH / 2 + 28 + stroke * 88;

      ctx.fillStyle = stroke < 0.5 ? 'rgba(239, 68, 68, 0.45)' : 'rgba(59, 130, 246, 0.35)';
      ctx.fillRect(centerX - cylW / 2 + 4, pistonY + 16, cylW - 8, centerY + cylH / 2 - (pistonY + 16));

      ctx.fillStyle = '#F5C518';
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 3;
      ctx.fillRect(centerX - cylW / 2 + 2, pistonY, cylW - 4, 18);
      ctx.strokeRect(centerX - cylW / 2 + 2, pistonY, cylW - 4, 18);

      ctx.fillStyle = '#060E1C';
      ctx.fillRect(centerX - 8, pistonY - 65, 16, 65);

      const wheelX = centerX + 170;
      const wheelY = centerY - 55;
      const wheelRadius = 52;
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(wheelX, wheelY, wheelRadius, 0, Math.PI * 2);
      ctx.stroke();

      const wheelAngle = t * Math.PI * 2;
      ctx.save();
      ctx.translate(wheelX, wheelY);
      ctx.rotate(wheelAngle);
      for (let s = 0; s < 4; s++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos((s * Math.PI) / 2) * wheelRadius, Math.sin((s * Math.PI) / 2) * wheelRadius);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = '#DC2626';
      ctx.fillRect(centerX - 40, centerY + cylH / 2 + 5, 80, 18);
      ctx.strokeRect(centerX - 40, centerY + cylH / 2 + 5, 80, 18);

      const th = Number(state.tempHot ?? 600);
      const tc = Number(state.tempCold ?? 300);
      const efficiency = ((1 - tc / th) * 100).toFixed(1);

      const hudX = width * 0.73;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 2.5;
      ctx.fillRect(hudX, 80, width * 0.23, 170);
      ctx.strokeRect(hudX, 80, width * 0.23, 170);

      ctx.fillStyle = '#060E1C';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('THERMAL READOUT', hudX + 14, 105);
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#DC2626';
      ctx.fillText(`Boiler Heat (Th): ${th} K`, hudX + 14, 134);
      ctx.fillStyle = '#2563EB';
      ctx.fillText(`Cold Sink (Tc): ${tc} K`, hudX + 14, 160);
      ctx.fillStyle = '#16A34A';
      ctx.fillText(`Efficiency: ${efficiency}%`, hudX + 14, 186);
      ctx.fillStyle = '#64748B';
      ctx.fillText(`Phase: ${stroke < 0.5 ? 'Expansion' : 'Reset'}`, hudX + 14, 216);
    },
  },

  // 4. ELECTRIC CIRCUIT & OHM'S LAW BOARD
  {
    id: 'ohms-law-circuit',
    title: 'Series Circuit & Bulb Lab (Electricity)',
    discipline: 'Electricity & Circuits',
    curriculumStandard: 'Cambridge IGCSE & Primary',
    metaphor: 'A clear copper loop connecting battery cells, a resistor dial, and a glowing glass bulb.',
    abstractConcept: "Ohm's Law: Current (I) = Voltage (V) ÷ Resistance (R).",
    summary:
      'Increase battery voltage or lower wire resistance to watch electric charges flow faster and brighten the classroom lamp!',
    controls: [
      { id: 'voltage', name: 'Battery Voltage (V)', type: 'slider', min: 3, max: 24, step: 3, default: 12, unit: 'V' },
      { id: 'resistance', name: 'Bulb Resistance (Ω)', type: 'slider', min: 2, max: 12, step: 2, default: 4, unit: 'Ω' },
    ],
    explanation: {
      physicalMechanism:
        'Battery cells push electric charges around a closed copper loop. Higher resistance slows the flow, while higher voltage pushes stronger current through the lamp filament.',
      everydayScience:
        'Flashlights, home ceiling bulbs, solar batteries, and phone chargers all work using controlled voltage and current.',
      examApplication:
        'Essential experiment in Basic Science, Cambridge IGCSE Physics (Electricity), WAEC, and NECO Practical Physics.',
    },
    drawMachine: (ctx, width, height, t, state) => {
      const voltage = Number(state.voltage ?? 12);
      const resistance = Number(state.resistance ?? 4);
      const current = Number((voltage / resistance).toFixed(2));

      ctx.fillStyle = '#060E1C';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText("CLOSED ELECTRIC CIRCUIT & OHM'S LAW LAB", 30, 34);

      const left = 80;
      const right = width * 0.64;
      const top = 110;
      const bottom = height - 70;

      // Copper Circuit Loop
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 8;
      ctx.strokeRect(left, top, right - left, bottom - top);

      // Battery Box (Left)
      ctx.fillStyle = '#F5C518';
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 3;
      ctx.fillRect(left - 28, (top + bottom) / 2 - 36, 56, 72);
      ctx.strokeRect(left - 28, (top + bottom) / 2 - 36, 56, 72);
      ctx.fillStyle = '#060E1C';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`${voltage}V`, left - 13, (top + bottom) / 2 + 4);

      // Resistor Zig-Zag Box (Bottom)
      const midX = (left + right) / 2;
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(midX - 50, bottom - 18, 100, 36);
      ctx.strokeRect(midX - 50, bottom - 18, 100, 36);
      ctx.fillStyle = '#060E1C';
      ctx.fillText(`${resistance} Ω`, midX - 15, bottom + 5);

      // Lamp Bulb (Top)
      const glow = Math.min(1, current / 6);
      ctx.fillStyle = `rgba(250, 204, 21, ${0.2 + glow * 0.8})`;
      ctx.beginPath();
      ctx.arc(midX, top, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Moving Current Dots around loop
      const speed = Math.max(0.5, current * 0.5);
      const perim = (right - left + (bottom - top)) * 2;
      ctx.fillStyle = '#0284C7';
      for (let d = 0; d < 10; d++) {
        const dist = (((t * speed + d / 10) % 1) * perim);
        let px = left;
        let py = top;
        const w = right - left;
        const h = bottom - top;
        if (dist < w) {
          px = left + dist;
          py = top;
        } else if (dist < w + h) {
          px = right;
          py = top + (dist - w);
        } else if (dist < w * 2 + h) {
          px = right - (dist - w - h);
          py = bottom;
        } else {
          px = left;
          py = bottom - (dist - w * 2 - h);
        }
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // HUD
      const hudX = width * 0.73;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 2.5;
      ctx.fillRect(hudX, 80, width * 0.23, 170);
      ctx.strokeRect(hudX, 80, width * 0.23, 170);

      ctx.fillStyle = '#060E1C';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('CIRCUIT METRICS', hudX + 14, 105);
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#D97706';
      ctx.fillText(`Voltage (V): ${voltage} V`, hudX + 14, 134);
      ctx.fillStyle = '#475569';
      ctx.fillText(`Resistance (R): ${resistance} Ω`, hudX + 14, 160);
      ctx.fillStyle = '#0284C7';
      ctx.fillText(`Current (I): ${current} A`, hudX + 14, 186);
      ctx.fillStyle = glow >= 0.45 ? '#16A34A' : '#EA580C';
      ctx.fillText(glow >= 0.45 ? 'Bulb Status: Bright' : 'Bulb Status: Dim', hudX + 14, 216);
    },
  },
];

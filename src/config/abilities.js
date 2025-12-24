// ============================================
// HAEVENWOOD - ABILITIES
// All 50 ability definitions
// ============================================

// === ABILITY TYPES ===
// single - Single target attack
// aoe_cone - Cone-shaped area attack
// aoe_self - Circle around self
// aoe_ground - Targeted ground area
// line - Piercing line attack
// chain - Bouncing between targets
// multi - Multiple projectiles
// dot - Damage over time
// buff - Self buff
// summon - Summon pet
// passive - Always active effect

// === UNARMED ABILITY (Fallback) ===

export const UNARMED_ABILITY = {
    unarmed_strike: {
        id: 'unarmed_strike',
        name: 'Unarmed Strike',
        slot: 'weapon',
        weaponType: 'unarmed',
        type: 'single',
        damagePercent: 0.25,
        cooldown: 2,
        energyCost: 0,
        manaCost: 0,
        range: 15,  // 1.5 world units (melee range)
        description: 'Weak punch when no weapon equipped. No resource cost.'
    }
};

// === WEAPON ABILITIES (Slot 1) ===

export const AXE_ABILITIES = {
    axe_slash: {
        id: 'axe_slash',
        name: 'Slash',
        slot: 'weapon',
        weaponType: 'axe',
        type: 'single',
        damagePercent: 1.0,
        cooldown: 1,
        energyCost: 10,
        manaCost: 0,
        range: 50,
        description: 'Fast, standard damage attack'
    },
    axe_cleave: {
        id: 'axe_cleave',
        name: 'Cleave',
        slot: 'weapon',
        weaponType: 'axe',
        type: 'aoe_cone',
        damagePercent: 0.6,
        cooldown: 3,
        energyCost: 35,
        manaCost: 0,
        range: 50,
        aoeAngle: 90,
        aoeRange: 80,
        description: 'Front arc, hits all enemies'
    },
    axe_stab: {
        id: 'axe_stab',
        name: 'Stab',
        slot: 'weapon',
        weaponType: 'axe',
        type: 'single',
        damagePercent: 1.2,
        cooldown: 4,
        energyCost: 20,
        manaCost: 0,
        range: 50,
        armorPen: 0.5,
        description: 'Ignores 50% resist'
    },
    axe_whirlwind: {
        id: 'axe_whirlwind',
        name: 'Whirlwind',
        slot: 'weapon',
        weaponType: 'axe',
        type: 'aoe_self',
        damagePercent: 0.8,
        cooldown: 5,
        energyCost: 50,
        manaCost: 0,
        range: 0,
        aoeRange: 100,
        description: 'Spin, hits all nearby'
    },
    axe_execute: {
        id: 'axe_execute',
        name: 'Execute',
        slot: 'weapon',
        weaponType: 'axe',
        type: 'single',
        damagePercent: 1.0,
        bonusDamagePercent: 1.0,
        bonusThreshold: 0.3,
        cooldown: 6,
        energyCost: 20,
        manaCost: 0,
        range: 50,
        description: '+100% dmg if target <30% HP'
    }
};

export const BOW_ABILITIES = {
    bow_quick: {
        id: 'bow_quick',
        name: 'Quick Shot',
        slot: 'weapon',
        weaponType: 'bow',
        type: 'single',
        damagePercent: 0.5,
        cooldown: 0.5,
        energyCost: 5,
        manaCost: 0,
        range: 300,
        description: 'Very fast ranged attack'
    },
    bow_power: {
        id: 'bow_power',
        name: 'Power Shot',
        slot: 'weapon',
        weaponType: 'bow',
        type: 'single',
        damagePercent: 2.0,
        cooldown: 4,
        energyCost: 20,
        manaCost: 0,
        range: 300,
        description: 'High damage, slow'
    },
    bow_multi: {
        id: 'bow_multi',
        name: 'Multishot',
        slot: 'weapon',
        weaponType: 'bow',
        type: 'multi',
        damagePercent: 0.6,
        projectileCount: 3,
        cooldown: 3,
        energyCost: 20,
        manaCost: 0,
        range: 300,
        spreadAngle: 30,
        description: '3 arrows spread'
    },
    bow_pierce: {
        id: 'bow_pierce',
        name: 'Piercing Arrow',
        slot: 'weapon',
        weaponType: 'bow',
        type: 'line',
        damagePercent: 1.0,
        cooldown: 5,
        energyCost: 35,
        manaCost: 0,
        range: 400,
        lineWidth: 20,
        description: 'Hits all in line'
    },
    bow_rain: {
        id: 'bow_rain',
        name: 'Rain of Arrows',
        slot: 'weapon',
        weaponType: 'bow',
        type: 'aoe_ground',
        damagePercent: 1.5,
        cooldown: 6,
        energyCost: 50,
        manaCost: 0,
        range: 250,
        aoeRange: 100,
        delay: 0.5,
        description: 'Delayed area damage'
    }
};

export const WAND_ABILITIES = {
    wand_bolt: {
        id: 'wand_bolt',
        name: 'Arcane Bolt',
        slot: 'weapon',
        weaponType: 'wand',
        type: 'single',
        damagePercent: 1.0,
        cooldown: 1.5,
        energyCost: 0,
        manaCost: 10,
        range: 300,
        description: 'Standard magic attack'
    },
    wand_fireball: {
        id: 'wand_fireball',
        name: 'Fireball',
        slot: 'weapon',
        weaponType: 'wand',
        type: 'aoe_ground',
        damagePercent: 1.2,
        cooldown: 4,
        energyCost: 0,
        manaCost: 35,
        range: 250,
        aoeRange: 60,
        description: 'Explodes on hit'
    },
    wand_chain: {
        id: 'wand_chain',
        name: 'Chain Lightning',
        slot: 'weapon',
        weaponType: 'wand',
        type: 'chain',
        damagePercent: 1.0,
        chainCount: 5,
        chainDecay: 0.2,
        cooldown: 5,
        energyCost: 0,
        manaCost: 35,
        range: 300,
        chainRange: 150,
        description: '-20% per bounce, 5 bounces'
    },
    wand_frost: {
        id: 'wand_frost',
        name: 'Frost Shard',
        slot: 'weapon',
        weaponType: 'wand',
        type: 'single',
        damagePercent: 0.8,
        cooldown: 3,
        energyCost: 0,
        manaCost: 20,
        range: 300,
        slowPercent: 0.3,
        slowDuration: 3,
        description: 'Slows 30% for 3s'
    },
    wand_ray: {
        id: 'wand_ray',
        name: 'Void Ray',
        slot: 'weapon',
        weaponType: 'wand',
        type: 'line',
        damagePercent: 1.0,
        cooldown: 6,
        energyCost: 0,
        manaCost: 50,
        range: 400,
        lineWidth: 30,
        description: 'Beam through enemies'
    }
};

// === OFFHAND ABILITIES (Slot 2) ===

export const SHIELD_ABILITIES = {
    shield_bash: {
        id: 'shield_bash',
        name: 'Shield Bash',
        slot: 'offhand',
        weaponType: 'shield',
        type: 'single',
        damagePercent: 0.5,
        cooldown: 4,
        energyCost: 20,
        manaCost: 0,
        range: 50,
        stunDuration: 1,
        description: 'Stun 1s'
    },
    shield_charge: {
        id: 'shield_charge',
        name: 'Shield Charge',
        slot: 'offhand',
        weaponType: 'shield',
        type: 'dash',
        damagePercent: 0.8,
        cooldown: 6,
        energyCost: 35,
        manaCost: 0,
        range: 150,
        knockback: 50,
        description: 'Dash + knockback'
    },
    shield_pummel: {
        id: 'shield_pummel',
        name: 'Pummel',
        slot: 'offhand',
        weaponType: 'shield',
        type: 'single',
        damagePercent: 0.3,
        cooldown: 5,
        energyCost: 20,
        manaCost: 0,
        range: 50,
        debuffStat: 'damage',
        debuffPercent: 0.25,
        debuffDuration: 5,
        description: '-25% enemy dmg 5s'
    },
    shield_slam: {
        id: 'shield_slam',
        name: 'Concussive Slam',
        slot: 'offhand',
        weaponType: 'shield',
        type: 'aoe_self',
        damagePercent: 0.4,
        cooldown: 7,
        energyCost: 35,
        manaCost: 0,
        range: 0,
        aoeRange: 80,
        slowPercent: 0.4,
        slowDuration: 3,
        description: 'Slows nearby enemies'
    },
    shield_revenge: {
        id: 'shield_revenge',
        name: 'Revenge',
        slot: 'offhand',
        weaponType: 'shield',
        type: 'buff',
        damagePercent: 0,
        cooldown: 8,
        energyCost: 10,
        manaCost: 0,
        buffStat: 'nextAttackDamage',
        buffPercent: 0.5,
        buffDuration: 10,
        description: 'Next hit +50% dmg'
    }
};

export const QUIVER_ABILITIES = {
    quiver_volley: {
        id: 'quiver_volley',
        name: 'Volley',
        slot: 'offhand',
        weaponType: 'quiver',
        type: 'aoe_ground',
        damagePercent: 0.6,
        cooldown: 5,
        energyCost: 35,
        manaCost: 0,
        range: 250,
        aoeRange: 100,
        description: 'Arrow rain area'
    },
    quiver_explosive: {
        id: 'quiver_explosive',
        name: 'Explosive Arrow',
        slot: 'offhand',
        weaponType: 'quiver',
        type: 'aoe_ground',
        damagePercent: 1.0,
        splashPercent: 0.5,
        cooldown: 4,
        energyCost: 20,
        manaCost: 0,
        range: 300,
        aoeRange: 60,
        description: 'Main + splash damage'
    },
    quiver_poison: {
        id: 'quiver_poison',
        name: 'Poison Arrow',
        slot: 'offhand',
        weaponType: 'quiver',
        type: 'dot',
        damagePercent: 0.5,
        dotPercent: 0.5,
        dotDuration: 5,
        dotTicks: 5,
        cooldown: 3,
        energyCost: 10,
        manaCost: 0,
        range: 300,
        description: 'Initial + DoT 5s'
    },
    quiver_cripple: {
        id: 'quiver_cripple',
        name: 'Crippling Shot',
        slot: 'offhand',
        weaponType: 'quiver',
        type: 'single',
        damagePercent: 0.6,
        cooldown: 5,
        energyCost: 20,
        manaCost: 0,
        range: 300,
        slowPercent: 0.5,
        slowDuration: 4,
        description: '-50% move 4s'
    },
    quiver_headshot: {
        id: 'quiver_headshot',
        name: 'Headshot',
        slot: 'offhand',
        weaponType: 'quiver',
        type: 'single',
        damagePercent: 0.8,
        cooldown: 6,
        energyCost: 20,
        manaCost: 0,
        range: 300,
        bonusCritChance: 0.5,
        description: '+50% crit chance'
    }
};

export const TOME_ABILITIES = {
    tome_meteor: {
        id: 'tome_meteor',
        name: 'Meteor',
        slot: 'offhand',
        weaponType: 'tome',
        type: 'aoe_ground',
        damagePercent: 2.0,
        cooldown: 8,
        energyCost: 0,
        manaCost: 50,
        range: 300,
        aoeRange: 100,
        delay: 1.0,
        description: 'Delayed big AOE'
    },
    tome_familiar: {
        id: 'tome_familiar',
        name: 'Summon Familiar',
        slot: 'offhand',
        weaponType: 'tome',
        type: 'summon',
        damagePercent: 0.2,
        cooldown: 15,
        energyCost: 0,
        manaCost: 35,
        summonDuration: 10,
        summonAttackSpeed: 1.0,
        description: 'Pet for 10s'
    },
    tome_burn: {
        id: 'tome_burn',
        name: 'Mana Burn',
        slot: 'offhand',
        weaponType: 'tome',
        type: 'single',
        damagePercent: 1.0,
        cooldown: 4,
        energyCost: 0,
        manaCost: 0,
        range: 300,
        manaRestore: 0.2,
        description: 'Restore 20% as mana'
    },
    tome_curse: {
        id: 'tome_curse',
        name: 'Curse',
        slot: 'offhand',
        weaponType: 'tome',
        type: 'single',
        damagePercent: 0.3,
        cooldown: 6,
        energyCost: 0,
        manaCost: 20,
        range: 300,
        debuffStat: 'damageTaken',
        debuffPercent: 0.25,
        debuffDuration: 5,
        description: '+25% dmg taken 5s'
    },
    tome_nova: {
        id: 'tome_nova',
        name: 'Arcane Nova',
        slot: 'offhand',
        weaponType: 'tome',
        type: 'aoe_self',
        damagePercent: 1.0,
        cooldown: 5,
        energyCost: 0,
        manaCost: 35,
        range: 0,
        aoeRange: 120,
        description: 'Burst around self'
    }
};

// === AMULET ABILITIES (Passive - Slot 3) ===

export const AMULET_ABILITIES = {
    amu_berserker: {
        id: 'amu_berserker',
        name: 'Berserker',
        slot: 'amulet',
        type: 'passive',
        trigger: 'on_attack',
        effect: {
            type: 'double_attack',
            chance: 0.15
        },
        description: '15% chance to attack twice'
    },
    amu_detonate: {
        id: 'amu_detonate',
        name: 'Detonation',
        slot: 'amulet',
        type: 'passive',
        trigger: 'on_kill',
        effect: {
            type: 'explode',
            damagePercent: 0.25,
            range: 80
        },
        description: 'Enemies explode on death (25% HP to nearby)'
    },
    amu_vamp: {
        id: 'amu_vamp',
        name: 'Vampiric',
        slot: 'amulet',
        type: 'passive',
        trigger: 'on_damage',
        effect: {
            type: 'lifesteal',
            percent: 0.05
        },
        description: 'Heal 5% of damage dealt'
    },
    amu_manashield: {
        id: 'amu_manashield',
        name: 'Mana Shield',
        slot: 'amulet',
        type: 'passive',
        trigger: 'on_hit',
        effect: {
            type: 'mana_absorb',
            percent: 0.20
        },
        description: '20% damage from mana instead'
    },
    amu_thorns: {
        id: 'amu_thorns',
        name: 'Thorns',
        slot: 'amulet',
        type: 'passive',
        trigger: 'on_hit',
        effect: {
            type: 'reflect',
            percent: 0.15
        },
        description: 'Reflect 15% damage'
    },
    amu_exec: {
        id: 'amu_exec',
        name: 'Executioner',
        slot: 'amulet',
        type: 'passive',
        trigger: 'on_attack',
        effect: {
            type: 'execute_bonus',
            threshold: 0.30,
            damageBonus: 0.30
        },
        description: '+30% dmg to <30% HP enemies'
    },
    amu_fortune: {
        id: 'amu_fortune',
        name: 'Fortune',
        slot: 'amulet',
        type: 'passive',
        trigger: 'on_kill',
        effect: {
            type: 'drop_rate',
            bonus: 0.25
        },
        description: '+25% item drop rate'
    },
    amu_quick: {
        id: 'amu_quick',
        name: 'Quickening',
        slot: 'amulet',
        type: 'passive',
        trigger: 'on_ability',
        effect: {
            type: 'cooldown_reset',
            chance: 0.10
        },
        description: '10% chance reset cooldown'
    },
    amu_wind: {
        id: 'amu_wind',
        name: 'Second Wind',
        slot: 'amulet',
        type: 'passive',
        trigger: 'on_kill',
        effect: {
            type: 'resource_gain',
            resource: 'energy',
            percentMax: 0.05
        },
        description: '+5% max energy on kill'
    },
    amu_chaos: {
        id: 'amu_chaos',
        name: 'Chaos Crit',
        slot: 'amulet',
        type: 'passive',
        trigger: 'on_crit',
        effect: {
            type: 'bonus_damage',
            element: 'chaos',
            percent: 0.20
        },
        description: 'Crits +20% as Chaos'
    }
};

// === RING ABILITIES (Passive - Slots 4 & 5) ===

export const RING_ABILITIES = {
    ring_energy: {
        id: 'ring_energy',
        name: 'Energy Leech',
        slot: 'ring',
        type: 'passive',
        trigger: 'on_kill',
        effect: {
            type: 'resource_gain',
            resource: 'energy',
            percentMax: 0.03
        },
        description: '+3% max energy on kill'
    },
    ring_momentum: {
        id: 'ring_momentum',
        name: 'Momentum',
        slot: 'ring',
        type: 'passive',
        trigger: 'on_kill',
        effect: {
            type: 'buff_stack',
            stat: 'moveSpeed',
            percentPerStack: 0.08,
            maxStacks: 5,
            duration: 4
        },
        description: '+8% move speed on kill (5 stacks, 4s decay)'
    },
    ring_blood: {
        id: 'ring_blood',
        name: 'Bloodthirst',
        slot: 'ring',
        type: 'passive',
        trigger: 'on_kill',
        effect: {
            type: 'resource_gain',
            resource: 'hp',
            percentMax: 0.02
        },
        description: '+2% max HP on kill'
    },
    ring_wisdom: {
        id: 'ring_wisdom',
        name: 'Wisdom',
        slot: 'ring',
        type: 'passive',
        trigger: 'on_kill',
        effect: {
            type: 'resource_gain',
            resource: 'mana',
            percentMax: 0.03
        },
        description: '+3% max mana on kill'
    },
    ring_chaos: {
        id: 'ring_chaos',
        name: 'Chaos Touch',
        slot: 'ring',
        type: 'passive',
        trigger: 'on_hit',
        effect: {
            type: 'bonus_damage',
            element: 'chaos',
            percent: 0.25,
            chance: 0.10
        },
        description: '10% chance +25% Chaos on hit'
    },
    ring_precision: {
        id: 'ring_precision',
        name: 'Precision',
        slot: 'ring',
        type: 'passive',
        trigger: 'on_kill',
        effect: {
            type: 'buff_stack',
            stat: 'critChance',
            flatPerStack: 0.05,
            maxStacks: 3,
            duration: 4
        },
        description: '+5% crit 4s after kill (3 stacks)'
    },
    ring_frenzy: {
        id: 'ring_frenzy',
        name: 'Frenzy',
        slot: 'ring',
        type: 'passive',
        trigger: 'on_kill',
        effect: {
            type: 'buff_stack',
            stat: 'attackSpeed',
            percentPerStack: 0.10,
            maxStacks: 3,
            duration: 4
        },
        description: '+10% atk speed 4s after kill (3 stacks)'
    },
    ring_fortify: {
        id: 'ring_fortify',
        name: 'Fortify',
        slot: 'ring',
        type: 'passive',
        trigger: 'on_kill',
        effect: {
            type: 'buff_stack',
            stat: 'armor',
            percentHpPerStack: 0.05,
            maxStacks: 5,
            duration: 4
        },
        description: '+5% HP as armor 4s after kill (5 stacks)'
    },
    ring_siphon: {
        id: 'ring_siphon',
        name: 'Mana Siphon',
        slot: 'ring',
        type: 'passive',
        trigger: 'on_hit',
        effect: {
            type: 'resource_gain',
            resource: 'mana',
            percentMax: 0.01
        },
        description: '+1% max mana per hit'
    },
    ring_regen: {
        id: 'ring_regen',
        name: 'Battle Regen',
        slot: 'ring',
        type: 'passive',
        trigger: 'in_combat',
        effect: {
            type: 'stat_bonus',
            stat: 'hpRegen',
            percentBonus: 0.50
        },
        description: '+50% HP regen in combat'
    }
};

// === COMBINED ABILITY LOOKUP ===

export const ABILITIES = {
    // Unarmed (fallback)
    ...UNARMED_ABILITY,
    // Weapons
    ...AXE_ABILITIES,
    ...BOW_ABILITIES,
    ...WAND_ABILITIES,
    // Offhands
    ...SHIELD_ABILITIES,
    ...QUIVER_ABILITIES,
    ...TOME_ABILITIES,
    // Accessories
    ...AMULET_ABILITIES,
    ...RING_ABILITIES
};

// === ABILITY HELPERS ===

/**
 * Get all abilities for a weapon type
 */
export function getWeaponAbilities(weaponType) {
    switch (weaponType) {
        case 'axe': return Object.values(AXE_ABILITIES);
        case 'bow': return Object.values(BOW_ABILITIES);
        case 'wand': return Object.values(WAND_ABILITIES);
        case 'shield': return Object.values(SHIELD_ABILITIES);
        case 'quiver': return Object.values(QUIVER_ABILITIES);
        case 'tome': return Object.values(TOME_ABILITIES);
        default: return [];
    }
}

/**
 * Get a random ability for a weapon type
 */
export function getRandomAbility(weaponType) {
    const abilities = getWeaponAbilities(weaponType);
    if (abilities.length === 0) return null;
    return abilities[Math.floor(Math.random() * abilities.length)];
}

/**
 * Get all amulet passives
 */
export function getAmuletAbilities() {
    return Object.values(AMULET_ABILITIES);
}

/**
 * Get all ring passives
 */
export function getRingAbilities() {
    return Object.values(RING_ABILITIES);
}

/**
 * Get a random amulet passive
 */
export function getRandomAmuletAbility() {
    const abilities = getAmuletAbilities();
    return abilities[Math.floor(Math.random() * abilities.length)];
}

/**
 * Get a random ring passive
 */
export function getRandomRingAbility() {
    const abilities = getRingAbilities();
    return abilities[Math.floor(Math.random() * abilities.length)];
}

/**
 * Get ability by ID
 */
export function getAbilityById(id) {
    return ABILITIES[id] || null;
}

/**
 * Get the unarmed ability (fallback when no weapon equipped)
 */
export function getUnarmedAbility() {
    return UNARMED_ABILITY.unarmed_strike;
}

/**
 * Altar DSP FX Wiring for Chonki
 * Modular 9-Slot Multi-FX System
 * Allows any effect module to be placed in any of the 9 slots.
 * Each slot maintains fully independent, memorized parameters.
 */

namespace AltarFX
{
    // ==========================================
    // 1. PROCESSOR HANDLES
    // ==========================================
    const var fxGate = Synth.getEffect("gate");
    const var fxTranspose = Synth.getEffect("transpose");
    const var fxPick = Synth.getEffect("pick");
    const var fxOctave = Synth.getEffect("octave");
    const var fxChug = Synth.getEffect("chug");
    const var fxPreEQ = Synth.getEffect("preEQ");
    const var fxPostEQ = Synth.getEffect("postEQ");

    const var fxSlots = [
        Synth.getEffect("modularSlot0"),
        Synth.getEffect("modularSlot1"),
        Synth.getEffect("modularSlot2"),
        Synth.getEffect("modularSlot3"),
        Synth.getEffect("modularSlot4"),
        Synth.getEffect("modularSlot5"),
        Synth.getEffect("modularSlot6"),
        Synth.getEffect("modularSlot7"),
        Synth.getEffect("modularSlot8")
    ];

    const var slotEQs = [
        Synth.getEffect("slotEQ0"),
        Synth.getEffect("slotEQ1"),
        Synth.getEffect("slotEQ2"),
        Synth.getEffect("slotEQ3"),
        Synth.getEffect("slotEQ4"),
        Synth.getEffect("slotEQ5"),
        Synth.getEffect("slotEQ6"),
        Synth.getEffect("slotEQ7"),
        Synth.getEffect("slotEQ8")
    ];

    inline function setFXParam(fx, paramName, value)
    {
        if (fx != 0)
        {
            local idx = fx.getAttributeIndex(paramName);
            if (idx != -1)
                fx.setAttribute(idx, value);
        }
    }

    // ==========================================
    // 2. STATE STORAGE PER SLOT (INDEPENDENT PARAMETERS)
    // ==========================================
    var activeSlot = 0;
    var isUpdatingUI = false;

    const var moduleNames = [
        "Empty",
        "Overdrive",
        "Amp",
        "Cab",
        "Reverb",
        "Delay",
        "Chorus",
        "Ringmod",
        "Pitch Shift",
        "Compressor",
        "Multiband",
        "EQ",
        "Clipper"
    ];

    var slotStates = [];

    for (var i = 0; i < 9; i++)
    {
        slotStates[i] = {
            module: 0,
            overdrive: {
                Mode: 0.0,
                Drive: 3.4,
                Tone: 0.06,
                FoldAmount: 1.0,
                Bits: 8.0,
                SRReduction: 16.0,
                CircuitBend: 0.0,
                Mix: 0.33,
                OutputGain: -2.8,
                Mono: 0.0
            },
            amp: {
                Mode: 0.0,
                InputGain: 11.2,
                Low: 4.2,
                Mid: -1.7,
                High: 3.7,
                Presence: 0.0,
                OutputGain: -12.1,
                Slim: 1.0,
                CleanToneStackMode: 1.0,
                DirtyToneStackMode: 1.0,
                DistortionMode: 0.0,
                Mono: 0.0,
                namPath: "",
                namName: "No Model"
            },
            cab: {
                Mix: 0.0,
                CabAGain: 0.0,
                CabAPan: 0.0,
                CabAAxis: 0.0,
                CabADistance: 20000.0,
                CabADelay: 0.0,
                CabBGain: 0.0,
                CabBPan: 0.0,
                CabBAxis: 0.0,
                CabBDistance: 20000.0,
                CabBDelay: 0.0,
                CabDesignerBypass: 0.0,
                cabAPath: "",
                cabAName: "",
                cabBPath: "",
                cabBName: ""
            },
            reverb: {
                ReverbMode: 3.0,
                Mix: 0.28,
                PreDelay: 0.0,
                RoomSize: 1.0,
                Decay: 0.66,
                DampingFrequency: 20000.0,
                ChorusDepth: 0.0
            },
            delay: {
                DelayMode: 2.0,
                Mix: 0.43,
                DelayTime: 0.66,
                Feedback: 0.5,
                Damping: 5100.0,
                Modulation: 0.3,
                StereoWidth: 0.5,
                DelayTempoSync: 0,
                DelayBPM: 120.0,
                DelayNoteIndex: 10
            },
            chorus: {
                ChorusMix: 0.5,
                ChorusVoices: 2.0,
                ChorusRate: 2.0,
                ChorusDepth: 0.5,
                ChorusFeedback: 0.38,
                ChorusDelayTime: 10.0,
                ChorusTone: 5900.0
            },
            ringmod: {
                RingmodMode: 0.0,
                RingmodMix: 0.43,
                RingmodFrequency: 217.0,
                RingmodDepth: 0.5,
                RingmodLFORate: 1.5,
                RingmodLFODepth: 0.5,
                RingmodFilterFrequency: 1100.0
            },
            pitchshifter: {
                Pitch: 0.0,
                Mix: 1.0,
                Algorithm: 0.0
            },
            compressor: {
                Threshold: -18.0,
                Ratio: 4.0,
                Attack: 20.0,
                Release: 100.0,
                OutputGain: 0.0,
                Mix: 1.0
            },
            multiband: {
                LowXOver: 200.0,
                HighXOver: 2500.0,
                Attack: 20.0,
                Release: 100.0,
                Mix: 1.0,
                LowThreshold: -18.0,
                LowRatio: 3.0,
                LowGain: 0.0,
                MidThreshold: -18.0,
                MidRatio: 3.0,
                MidGain: 0.0,
                HighThreshold: -18.0,
                HighRatio: 3.0,
                HighGain: 0.0
            },
            clipper: {
                Gain: 0.0,
                Ceiling: 0.0,
                OutputGain: 0.0,
                Mix: 1.0
            }
        };
    }

    // ==========================================
    // 3. UI PANELS & SLOTS NAVIGATION
    // ==========================================
    const var pnlModularEmpty = Content.getComponent("pnlModularEmpty");
    const var pnlModularA = Content.getComponent("pnlModularA");
    const var pnlModularB = Content.getComponent("pnlModularB");
    const var pnlModularC = Content.getComponent("pnlModularC");
    const var pnlModularD = Content.getComponent("pnlModularD");
    const var pnlModularE = Content.getComponent("pnlModularE");
    const var pnlModularF = Content.getComponent("pnlModularF");
    const var pnlModularG = Content.getComponent("pnlModularG");
    const var pnlModularPitchShift = Content.getComponent("pnlModularPitchShift");
    const var pnlModularCompressor = Content.getComponent("pnlModularCompressor");
    const var pnlModularMultiband = Content.getComponent("pnlModularMultiband");
    const var pnlModularEQ = Content.getComponent("pnlModularEQ");
    const var pnlModularClipper = Content.getComponent("pnlModularClipper");
    const var fltModularEQs = [
        Content.getComponent("fltModularEQ0"),
        Content.getComponent("fltModularEQ1"),
        Content.getComponent("fltModularEQ2"),
        Content.getComponent("fltModularEQ3"),
        Content.getComponent("fltModularEQ4"),
        Content.getComponent("fltModularEQ5"),
        Content.getComponent("fltModularEQ6"),
        Content.getComponent("fltModularEQ7"),
        Content.getComponent("fltModularEQ8")
    ];
    const var pnlPreEQ = Content.getComponent("pnlPreEQ");
    const var pnlPostEQ = Content.getComponent("pnlPostEQ");

    const var modulePanels = [
        pnlModularEmpty,        // 0
        pnlModularA,            // 1: Overdrive
        pnlModularB,            // 2: Amp
        pnlModularC,            // 3: Cab
        pnlModularD,            // 4: Reverb
        pnlModularE,            // 5: Delay
        pnlModularF,            // 6: Chorus
        pnlModularG,            // 7: Ringmod
        pnlModularPitchShift,   // 8: Pitch Shift
        pnlModularCompressor,   // 9: Compressor
        pnlModularMultiband,    // 10: Multiband
        pnlModularEQ,           // 11: EQ
        pnlModularClipper       // 12: Clipper
    ];

    const var btnSlots = [
        Content.getComponent("btnSlot0"),
        Content.getComponent("btnSlot1"),
        Content.getComponent("btnSlot2"),
        Content.getComponent("btnSlot3"),
        Content.getComponent("btnSlot4"),
        Content.getComponent("btnSlot5"),
        Content.getComponent("btnSlot6"),
        Content.getComponent("btnSlot7"),
        Content.getComponent("btnSlot8")
    ];

    const var cmbSlots = [
        Content.getComponent("cmbSlot0"),
        Content.getComponent("cmbSlot1"),
        Content.getComponent("cmbSlot2"),
        Content.getComponent("cmbSlot3"),
        Content.getComponent("cmbSlot4"),
        Content.getComponent("cmbSlot5"),
        Content.getComponent("cmbSlot6"),
        Content.getComponent("cmbSlot7"),
        Content.getComponent("cmbSlot8")
    ];

    const var btnBypassSlots = [
        Content.getComponent("btnBypassSlot0"),
        Content.getComponent("btnBypassSlot1"),
        Content.getComponent("btnBypassSlot2"),
        Content.getComponent("btnBypassSlot3"),
        Content.getComponent("btnBypassSlot4"),
        Content.getComponent("btnBypassSlot5"),
        Content.getComponent("btnBypassSlot6"),
        Content.getComponent("btnBypassSlot7"),
        Content.getComponent("btnBypassSlot8")
    ];

    var slotBypassed = [false, false, false, false, false, false, false, false, false];

    const var btnPreEQ = Content.getComponent("btnPreEQ");
    const var btnPostEQ = Content.getComponent("btnPostEQ");

    const var btnDelayComp = Content.getComponent("btnDelayComp");
    const var lblDelayCompStatus = Content.getComponent("lblDelayCompStatus");
    var isDelayCompEnabled = true;

    // ==========================================
    // 4. UI CONTROLS DEFINITIONS
    // ==========================================

    // Amp
    const var knbAmpMode = Content.getComponent("knbAmpMode");
    const var knbAmpInput = Content.getComponent("knbAmpInput");
    const var knbAmpLow = Content.getComponent("knbAmpLow");
    const var knbAmpMid = Content.getComponent("knbAmpMid");
    const var knbAmpHigh = Content.getComponent("knbAmpHigh");
    const var knbAmpPresence = Content.getComponent("knbAmpPresence");
    const var knbAmpOutput = Content.getComponent("knbAmpOutput");
    const var knbAmpSlim = Content.getComponent("knbAmpSlim");
    const var cmbAmpCleanToneStackMode = Content.getComponent("cmbAmpCleanToneStackMode");
    const var cmbAmpDirtyToneStackMode = Content.getComponent("cmbAmpDirtyToneStackMode");
    const var cmbAmpDirtyDistortionMode = Content.getComponent("cmbAmpDirtyDistortionMode");
    const var btnBrowseNAM = Content.getComponent("btnBrowseNAM");
    const var lblNAMName = Content.getComponent("lblNAMName");

    // Overdrive
    const var knbOverdriveMode = Content.getComponent("knbOverdriveMode");
    const var knbOverdriveDrive = Content.getComponent("knbOverdriveDrive");
    const var knbOverdriveTone = Content.getComponent("knbOverdriveTone");
    const var knbOverdriveFoldAmount = Content.getComponent("knbOverdriveFoldAmount");
    const var knbOverdriveBits = Content.getComponent("knbOverdriveBits");
    const var knbOverdriveSRReduction = Content.getComponent("knbOverdriveSRReduction");
    const var knbOverdriveCircuitBend = Content.getComponent("knbOverdriveCircuitBend");
    const var knbOverdriveMix = Content.getComponent("knbOverdriveMix");
    const var knbOverdriveOutputGain = Content.getComponent("knbOverdriveOutputGain");

    // Cab
    const var knbCabMix = Content.getComponent("knbCabMix");
    const var knbCabAGain = Content.getComponent("knbCabAGain");
    const var knbCabAPan = Content.getComponent("knbCabAPan");
    const var knbCabAAxis = Content.getComponent("knbCabAAxis");
    const var knbCabADistance = Content.getComponent("knbCabADistance");
    const var knbCabADelay = Content.getComponent("knbCabADelay");
    const var knbCabBGain = Content.getComponent("knbCabBGain");
    const var knbCabBPan = Content.getComponent("knbCabBPan");
    const var knbCabBAxis = Content.getComponent("knbCabBAxis");
    const var knbCabBDistance = Content.getComponent("knbCabBDistance");
    const var knbCabBDelay = Content.getComponent("knbCabBDelay");
    const var btnBrowseCabA = Content.getComponent("btnBrowseCabA");
    const var lblCabAName = Content.getComponent("lblCabAName");
    const var btnBrowseCabB = Content.getComponent("btnBrowseCabB");
    const var lblCabBName = Content.getComponent("lblCabBName");

    // Reverb
    const var knbReverbMode = Content.getComponent("knbReverbMode");
    const var knbReverbMix = Content.getComponent("knbReverbMix");
    const var knbReverbPreDelay = Content.getComponent("knbReverbPreDelay");
    const var knbReverbRoomSize = Content.getComponent("knbReverbRoomSize");
    const var knbReverbDecay = Content.getComponent("knbReverbDecay");
    const var knbReverbDampingFrequency = Content.getComponent("knbReverbDampingFrequency");
    const var knbReverbChorusDepth = Content.getComponent("knbReverbChorusDepth");

    // Delay
    const var knbDelayMode = Content.getComponent("knbDelayMode");
    const var knbDelayMix = Content.getComponent("knbDelayMix");
    const var knbDelayDelayTime = Content.getComponent("knbDelayDelayTime");
    const var knbDelayFeedback = Content.getComponent("knbDelayFeedback");
    const var knbDelayDamping = Content.getComponent("knbDelayDamping");
    const var knbDelayModulation = Content.getComponent("knbDelayModulation");
    const var knbDelayStereoWidth = Content.getComponent("knbDelayStereoWidth");
    const var btnDelayTempoSync = Content.getComponent("btnDelayTempoSync");
    const var knbDelayNote = Content.getComponent("knbDelayNote");
    const var lblDelayNoteValue = Content.getComponent("lblDelayNoteValue");
    const var lblDelayTempo = Content.getComponent("lblDelayTempo");

    // Chorus
    const var knbChorusMix = Content.getComponent("knbChorusMix");
    const var knbChorusVoices = Content.getComponent("knbChorusVoices");
    const var knbChorusRate = Content.getComponent("knbChorusRate");
    const var knbChorusDepth = Content.getComponent("knbChorusDepth");
    const var knbChorusFeedback = Content.getComponent("knbChorusFeedback");
    const var knbChorusDelayTime = Content.getComponent("knbChorusDelayTime");
    const var knbChorusTone = Content.getComponent("knbChorusTone");

    // Ringmod
    const var knbRingmodMode = Content.getComponent("knbRingmodMode");
    const var knbRingmodMix = Content.getComponent("knbRingmodMix");
    const var knbRingmodFrequency = Content.getComponent("knbRingmodFrequency");
    const var knbRingmodDepth = Content.getComponent("knbRingmodDepth");
    const var knbRingmodLFORate = Content.getComponent("knbRingmodLFORate");
    const var knbRingmodLFODepth = Content.getComponent("knbRingmodLFODepth");
    const var knbRingmodFilterFrequency = Content.getComponent("knbRingmodFilterFrequency");

    // Pitch Shifter
    const var knbPitchShiftPitch = Content.getComponent("knbPitchShiftPitch");
    const var knbPitchShiftMix = Content.getComponent("knbPitchShiftMix");
    const var knbPitchShiftAlgorithm = Content.getComponent("knbPitchShiftAlgorithm");

    // Compressor
    const var knbCompThreshold = Content.getComponent("knbCompThreshold");
    const var knbCompRatio = Content.getComponent("knbCompRatio");
    const var knbCompAttack = Content.getComponent("knbCompAttack");
    const var knbCompRelease = Content.getComponent("knbCompRelease");
    const var knbCompOutput = Content.getComponent("knbCompOutput");
    const var knbCompMix = Content.getComponent("knbCompMix");

    // Multiband Compressor
    const var knbMBCLowXOver = Content.getComponent("knbMBCLowXOver");
    const var knbMBCHighXOver = Content.getComponent("knbMBCHighXOver");
    const var knbMBCAttack = Content.getComponent("knbMBCAttack");
    const var knbMBCRelease = Content.getComponent("knbMBCRelease");
    const var knbMBCMix = Content.getComponent("knbMBCMix");
    const var knbMBCLowThreshold = Content.getComponent("knbMBCLowThreshold");
    const var knbMBCLowRatio = Content.getComponent("knbMBCLowRatio");
    const var knbMBCLowGain = Content.getComponent("knbMBCLowGain");
    const var knbMBCMidThreshold = Content.getComponent("knbMBCMidThreshold");
    const var knbMBCMidRatio = Content.getComponent("knbMBCMidRatio");
    const var knbMBCMidGain = Content.getComponent("knbMBCMidGain");
    const var knbMBCHighThreshold = Content.getComponent("knbMBCHighThreshold");
    const var knbMBCHighRatio = Content.getComponent("knbMBCHighRatio");
    const var knbMBCHighGain = Content.getComponent("knbMBCHighGain");

    // Clipper
    const var knbClipperGain = Content.getComponent("knbClipperGain");
    const var knbClipperCeiling = Content.getComponent("knbClipperCeiling");
    const var knbClipperOutput = Content.getComponent("knbClipperOutput");
    const var knbClipperMix = Content.getComponent("knbClipperMix");

    // Pre-FX
    const var knbGateThreshold = Content.getComponent("knbGateThreshold");
    const var knbGateAttack = Content.getComponent("knbGateAttack");
    const var knbGateRelease = Content.getComponent("knbGateRelease");
    const var btnTranspose = Content.getComponent("btnTranspose");
    const var knbTranspose = Content.getComponent("knbTranspose");
    const var btnOctave = Content.getComponent("btnOctave");
    const var knbOctave = Content.getComponent("knbOctave");
    const var knbChugStrength = Content.getComponent("knbChugStrength");
    const var knbPickStrength = Content.getComponent("knbPickStrength");

    // NAM Cable Support
    const var grm = Engine.getGlobalRoutingManager();
    const var namCable = grm.getCable("nam");

    inline function loadNAMModelFile(filePath, displayName)
    {
        if (filePath == "")
            return;

        var f = FileSystem.fromAbsolutePath(filePath);
        if (!f.isFile())
            return;

        var json = f.loadAsObject();
        if (isDefined(json))
        {
            namCable.sendData(json);
            slotStates[activeSlot].amp.namPath = filePath;
            slotStates[activeSlot].amp.namName = (displayName != "") ? displayName : f.toString(3);
            if (lblNAMName != 0)
                lblNAMName.set("text", slotStates[activeSlot].amp.namName);
        }
    }

    inline function onFileSelectedNAM(file)
    {
        if (!file.isFile())
            return;

        loadNAMModelFile(file.toString(0), file.toString(3));
    }

    inline function onBtnBrowseNAM(component, value)
    {
        if (value)
        {
            component.setValue(0);
            FileSystem.browse(FileSystem.getFolder(FileSystem.Samples), false, "*.nam;*.json", onFileSelectedNAM);
        }
    }

    if (btnBrowseNAM != 0)
    {
        btnBrowseNAM.set("isMomentary", true);
        btnBrowseNAM.set("saveInPreset", false);
        btnBrowseNAM.setValue(0);
        btnBrowseNAM.setControlCallback(onBtnBrowseNAM);
    }

    // Cab IR File Browsing
    inline function onFileSelectedCabA(file)
    {
        if (!file.isFile())
            return;

        slotStates[activeSlot].cab.cabAPath = file.toString(0);
        slotStates[activeSlot].cab.cabAName = file.toString(3);
        if (lblCabAName != 0)
            lblCabAName.set("text", file.toString(3));

        local asp = Synth.getAudioSampleProcessor("modularSlot" + activeSlot);
        if (asp != 0)
        {
            local irSlotA = asp.getAudioFile(0);
            if (irSlotA != 0)
                irSlotA.loadFile(slotStates[activeSlot].cab.cabAPath);
        }
    }

    inline function onBtnBrowseCabA(component, value)
    {
        if (value)
            FileSystem.browse(FileSystem.getFolder(FileSystem.AudioFiles), false, "*.wav;*.aif;*.aiff", onFileSelectedCabA);
    }

    inline function onFileSelectedCabB(file)
    {
        if (!file.isFile())
            return;

        slotStates[activeSlot].cab.cabBPath = file.toString(0);
        slotStates[activeSlot].cab.cabBName = file.toString(3);
        if (lblCabBName != 0)
            lblCabBName.set("text", file.toString(3));

        local asp = Synth.getAudioSampleProcessor("modularSlot" + activeSlot);
        if (asp != 0)
        {
            local irSlotB = asp.getAudioFile(1);
            if (irSlotB != 0)
                irSlotB.loadFile(slotStates[activeSlot].cab.cabBPath);
        }
    }

    inline function onBtnBrowseCabB(component, value)
    {
        if (value)
            FileSystem.browse(FileSystem.getFolder(FileSystem.AudioFiles), false, "*.wav;*.aif;*.aiff", onFileSelectedCabB);
    }

    if (btnBrowseCabA != 0)
        btnBrowseCabA.setControlCallback(onBtnBrowseCabA);
    if (btnBrowseCabB != 0)
        btnBrowseCabB.setControlCallback(onBtnBrowseCabB);

    // ==========================================
    // 5. PARAMETER PUSHING (STATE -> C++ DSP)
    // ==========================================
    inline function pushSlotParamsToDSP(slotIdx, modIdx)
    {
        local fx = fxSlots[slotIdx];
        if (fx == 0) return;

        setFXParam(fx, "Module", modIdx);

        if (modIdx == 1) // Overdrive
        {
            local od = slotStates[slotIdx].overdrive;
            setFXParam(fx, "ODMode", od.Mode);
            setFXParam(fx, "ODDrive", od.Drive);
            setFXParam(fx, "ODTone", od.Tone);
            setFXParam(fx, "ODFoldAmount", od.FoldAmount);
            setFXParam(fx, "ODBits", od.Bits);
            setFXParam(fx, "ODSRReduction", od.SRReduction);
            setFXParam(fx, "ODCircuitBend", od.CircuitBend);
            setFXParam(fx, "ODMix", od.Mix);
            setFXParam(fx, "ODOutputGain", od.OutputGain);
            setFXParam(fx, "ODMono", od.Mono);
        }
        else if (modIdx == 2) // Amp
        {
            local a = slotStates[slotIdx].amp;
            setFXParam(fx, "AmpMode", a.Mode);
            setFXParam(fx, "AmpInputGain", a.InputGain);
            setFXParam(fx, "AmpLow", a.Low);
            setFXParam(fx, "AmpMid", a.Mid);
            setFXParam(fx, "AmpHigh", a.High);
            setFXParam(fx, "AmpPresence", a.Presence);
            setFXParam(fx, "AmpOutputGain", a.OutputGain);
            setFXParam(fx, "AmpSlim", a.Slim);
            setFXParam(fx, "AmpCleanToneStackMode", a.CleanToneStackMode);
            setFXParam(fx, "AmpDirtyToneStackMode", a.DirtyToneStackMode);
            setFXParam(fx, "AmpDistortionMode", a.DistortionMode);
            setFXParam(fx, "AmpMono", a.Mono);
        }
        else if (modIdx == 3) // Cab
        {
            local c = slotStates[slotIdx].cab;
            setFXParam(fx, "CabMix", c.Mix);
            setFXParam(fx, "CabAGain", c.CabAGain);
            setFXParam(fx, "CabAPan", c.CabAPan);
            setFXParam(fx, "CabAAxis", c.CabAAxis);
            setFXParam(fx, "CabADistance", c.CabADistance);
            setFXParam(fx, "CabADelay", c.CabADelay);
            setFXParam(fx, "CabBGain", c.CabBGain);
            setFXParam(fx, "CabBPan", c.CabBPan);
            setFXParam(fx, "CabBAxis", c.CabBAxis);
            setFXParam(fx, "CabBDistance", c.CabBDistance);
            setFXParam(fx, "CabBDelay", c.CabBDelay);
            setFXParam(fx, "CabDesignerBypass", c.CabDesignerBypass);
        }
        else if (modIdx == 4) // Reverb
        {
            local r = slotStates[slotIdx].reverb;
            setFXParam(fx, "ReverbMode", r.ReverbMode);
            setFXParam(fx, "ReverbMix", r.Mix);
            setFXParam(fx, "ReverbPreDelay", r.PreDelay);
            setFXParam(fx, "ReverbRoomSize", r.RoomSize);
            setFXParam(fx, "ReverbDecay", r.Decay);
            setFXParam(fx, "ReverbDampingFrequency", r.DampingFrequency);
            setFXParam(fx, "ReverbChorusDepth", r.ChorusDepth);
        }
        else if (modIdx == 5) // Delay
        {
            local d = slotStates[slotIdx].delay;
            setFXParam(fx, "DelayMode", d.DelayMode);
            setFXParam(fx, "DelayMix", d.Mix);
            setFXParam(fx, "DelayDelayTime", d.DelayTime);
            setFXParam(fx, "DelayFeedback", d.Feedback);
            setFXParam(fx, "DelayDamping", d.Damping);
            setFXParam(fx, "DelayModulation", d.Modulation);
            setFXParam(fx, "DelayStereoWidth", d.StereoWidth);
        }
        else if (modIdx == 6) // Chorus
        {
            local ch = slotStates[slotIdx].chorus;
            setFXParam(fx, "ChorusMix", ch.ChorusMix);
            setFXParam(fx, "ChorusVoices", ch.ChorusVoices);
            setFXParam(fx, "ChorusRate", ch.ChorusRate);
            setFXParam(fx, "ChorusDepth", ch.ChorusDepth);
            setFXParam(fx, "ChorusFeedback", ch.ChorusFeedback);
            setFXParam(fx, "ChorusDelayTime", ch.ChorusDelayTime);
            setFXParam(fx, "ChorusTone", ch.ChorusTone);
        }
        else if (modIdx == 7) // Ringmod
        {
            local rm = slotStates[slotIdx].ringmod;
            setFXParam(fx, "RingmodMode", rm.RingmodMode);
            setFXParam(fx, "RingmodMix", rm.RingmodMix);
            setFXParam(fx, "RingmodFrequency", rm.RingmodFrequency);
            setFXParam(fx, "RingmodDepth", rm.RingmodDepth);
            setFXParam(fx, "RingmodLFORate", rm.RingmodLFORate);
            setFXParam(fx, "RingmodLFODepth", rm.RingmodLFODepth);
            setFXParam(fx, "RingmodFilterFrequency", rm.RingmodFilterFrequency);
        }
        else if (modIdx == 8) // Pitch Shifter
        {
            local ps = slotStates[slotIdx].pitchshifter;
            setFXParam(fx, "PitchShiftPitch", ps.Pitch);
            setFXParam(fx, "PitchShiftMix", ps.Mix);
            setFXParam(fx, "PitchShiftAlgorithm", ps.Algorithm);
        }
        else if (modIdx == 9) // Compressor
        {
            local comp = slotStates[slotIdx].compressor;
            setFXParam(fx, "CompThreshold", comp.Threshold);
            setFXParam(fx, "CompRatio", comp.Ratio);
            setFXParam(fx, "CompAttack", comp.Attack);
            setFXParam(fx, "CompRelease", comp.Release);
            setFXParam(fx, "CompOutputGain", comp.OutputGain);
            setFXParam(fx, "CompMix", comp.Mix);
        }
        else if (modIdx == 10) // Multiband Compressor
        {
            local mbc = slotStates[slotIdx].multiband;
            setFXParam(fx, "MBCLowXOver", mbc.LowXOver);
            setFXParam(fx, "MBCHighXOver", mbc.HighXOver);
            setFXParam(fx, "MBCLowThreshold", mbc.LowThreshold);
            setFXParam(fx, "MBCLowRatio", mbc.LowRatio);
            setFXParam(fx, "MBCLowGain", mbc.LowGain);
            setFXParam(fx, "MBCMidThreshold", mbc.MidThreshold);
            setFXParam(fx, "MBCMidRatio", mbc.MidRatio);
            setFXParam(fx, "MBCMidGain", mbc.MidGain);
            setFXParam(fx, "MBCHighThreshold", mbc.HighThreshold);
            setFXParam(fx, "MBCHighRatio", mbc.HighRatio);
            setFXParam(fx, "MBCHighGain", mbc.HighGain);
            setFXParam(fx, "MBCAttack", mbc.Attack);
            setFXParam(fx, "MBCRelease", mbc.Release);
            setFXParam(fx, "MBCMix", mbc.Mix);
        }
        else if (modIdx == 11) // EQ
        {
            // EQ audio processing is handled by the dedicated CurveEq processor slotEQ0..8
        }
        else if (modIdx == 12) // Clipper
        {
            local clp = slotStates[slotIdx].clipper;
            setFXParam(fx, "ClipperGain", clp.Gain);
            setFXParam(fx, "ClipperCeiling", clp.Ceiling);
            setFXParam(fx, "ClipperOutputGain", clp.OutputGain);
            setFXParam(fx, "ClipperMix", clp.Mix);
        }
    }

    // ==========================================
    // 6. UI CONTROLS SYNCING (STATE -> KNOBS)
    // ==========================================
    inline function updateModularEQTileVisibility(targetSlot)
    {
        local s = 0;
        for (s = 0; s < 9; s++)
        {
            if (fltModularEQs[s] != 0)
                fltModularEQs[s].set("visible", s == targetSlot);
        }
    }

    inline function syncControlsToSlot(slotIdx, modIdx)
    {
        isUpdatingUI = true;

        if (modIdx == 1) // Overdrive
        {
            local od = slotStates[slotIdx].overdrive;
            knbOverdriveMode.setValue(od.Mode);
            knbOverdriveDrive.setValue(od.Drive);
            knbOverdriveTone.setValue(od.Tone);
            knbOverdriveFoldAmount.setValue(od.FoldAmount);
            knbOverdriveBits.setValue(od.Bits);
            knbOverdriveSRReduction.setValue(od.SRReduction);
            knbOverdriveCircuitBend.setValue(od.CircuitBend);
            knbOverdriveMix.setValue(od.Mix);
            knbOverdriveOutputGain.setValue(od.OutputGain);
        }
        else if (modIdx == 2) // Amp
        {
            local a = slotStates[slotIdx].amp;
            knbAmpMode.setValue(a.Mode);
            knbAmpInput.setValue(a.InputGain);
            knbAmpLow.setValue(a.Low);
            knbAmpMid.setValue(a.Mid);
            knbAmpHigh.setValue(a.High);
            knbAmpPresence.setValue(a.Presence);
            knbAmpOutput.setValue(a.OutputGain);
            if (knbAmpSlim != 0) knbAmpSlim.setValue(a.Slim);
            cmbAmpCleanToneStackMode.setValue(a.CleanToneStackMode + 1.0);
            cmbAmpDirtyToneStackMode.setValue(a.DirtyToneStackMode + 1.0);
            cmbAmpDirtyDistortionMode.setValue(a.DistortionMode + 1.0);
            if (lblNAMName != 0) lblNAMName.set("text", a.namName);
        }
        else if (modIdx == 3) // Cab
        {
            local c = slotStates[slotIdx].cab;
            knbCabMix.setValue(c.Mix);
            knbCabAGain.setValue(c.CabAGain);
            knbCabAPan.setValue(c.CabAPan);
            knbCabAAxis.setValue(c.CabAAxis);
            knbCabADistance.setValue(c.CabADistance);
            knbCabADelay.setValue(c.CabADelay);
            knbCabBGain.setValue(c.CabBGain);
            knbCabBPan.setValue(c.CabBPan);
            knbCabBAxis.setValue(c.CabBAxis);
            knbCabBDistance.setValue(c.CabBDistance);
            knbCabBDelay.setValue(c.CabBDelay);
            if (lblCabAName != 0) lblCabAName.set("text", c.cabAName);
            if (lblCabBName != 0) lblCabBName.set("text", c.cabBName);
        }
        else if (modIdx == 4) // Reverb
        {
            local r = slotStates[slotIdx].reverb;
            knbReverbMode.setValue(r.ReverbMode);
            knbReverbMix.setValue(r.Mix);
            knbReverbPreDelay.setValue(r.PreDelay);
            knbReverbRoomSize.setValue(r.RoomSize);
            knbReverbDecay.setValue(r.Decay);
            knbReverbDampingFrequency.setValue(r.DampingFrequency);
            knbReverbChorusDepth.setValue(r.ChorusDepth);
        }
        else if (modIdx == 5) // Delay
        {
            local d = slotStates[slotIdx].delay;
            knbDelayMode.setValue(d.DelayMode);
            knbDelayMix.setValue(d.Mix);
            knbDelayDelayTime.setValue(d.DelayTime);
            knbDelayFeedback.setValue(d.Feedback);
            knbDelayDamping.setValue(d.Damping);
            knbDelayModulation.setValue(d.Modulation);
            knbDelayStereoWidth.setValue(d.StereoWidth);

            local isSync = (isDefined(d.DelayTempoSync) && d.DelayTempoSync > 0.5);
            local bpmVal = isDefined(d.DelayBPM) ? d.DelayBPM : 120.0;
            local noteIdx = isDefined(d.DelayNoteIndex) ? Math.round(d.DelayNoteIndex) : 10;

            if (btnDelayTempoSync != 0)
            {
                btnDelayTempoSync.setValue(isSync ? 1 : 0);
                btnDelayTempoSync.set("text", isSync ? "Time: Sync" : "Time: Free");
            }
            if (lblDelayTempo != 0) lblDelayTempo.set("text", "" + Math.round(bpmVal));
            if (knbDelayNote != 0)
            {
                knbDelayNote.setValue(noteIdx);
                knbDelayNote.set("visible", isSync);
            }
            if (knbDelayDelayTime != 0) knbDelayDelayTime.set("visible", !isSync);
            if (lblDelayNoteValue != 0)
            {
                lblDelayNoteValue.set("visible", isSync);
                lblDelayNoteValue.set("text", (noteIdx >= 0 && noteIdx < delayNoteNames.length) ? delayNoteNames[noteIdx] : "");
            }
        }
        else if (modIdx == 6) // Chorus
        {
            local ch = slotStates[slotIdx].chorus;
            knbChorusMix.setValue(ch.ChorusMix);
            knbChorusVoices.setValue(ch.ChorusVoices);
            knbChorusRate.setValue(ch.ChorusRate);
            knbChorusDepth.setValue(ch.ChorusDepth);
            knbChorusFeedback.setValue(ch.ChorusFeedback);
            knbChorusDelayTime.setValue(ch.ChorusDelayTime);
            knbChorusTone.setValue(ch.ChorusTone);
        }
        else if (modIdx == 7) // Ringmod
        {
            local rm = slotStates[slotIdx].ringmod;
            knbRingmodMode.setValue(rm.RingmodMode);
            knbRingmodMix.setValue(rm.RingmodMix);
            knbRingmodFrequency.setValue(rm.RingmodFrequency);
            knbRingmodDepth.setValue(rm.RingmodDepth);
            knbRingmodLFORate.setValue(rm.RingmodLFORate);
            knbRingmodLFODepth.setValue(rm.RingmodLFODepth);
            knbRingmodFilterFrequency.setValue(rm.RingmodFilterFrequency);
        }
        else if (modIdx == 8) // Pitch Shifter
        {
            local ps = slotStates[slotIdx].pitchshifter;
            knbPitchShiftPitch.setValue(ps.Pitch);
            knbPitchShiftMix.setValue(ps.Mix);
            knbPitchShiftAlgorithm.setValue(ps.Algorithm);
        }
        else if (modIdx == 9) // Compressor
        {
            local comp = slotStates[slotIdx].compressor;
            knbCompThreshold.setValue(comp.Threshold);
            knbCompRatio.setValue(comp.Ratio);
            knbCompAttack.setValue(comp.Attack);
            knbCompRelease.setValue(comp.Release);
            knbCompOutput.setValue(comp.OutputGain);
            knbCompMix.setValue(comp.Mix);
        }
        else if (modIdx == 10) // Multiband Compressor
        {
            local mbc = slotStates[slotIdx].multiband;
            knbMBCLowXOver.setValue(mbc.LowXOver);
            knbMBCHighXOver.setValue(mbc.HighXOver);
            knbMBCAttack.setValue(mbc.Attack);
            knbMBCRelease.setValue(mbc.Release);
            knbMBCMix.setValue(mbc.Mix);
            knbMBCLowThreshold.setValue(mbc.LowThreshold);
            knbMBCLowRatio.setValue(mbc.LowRatio);
            knbMBCLowGain.setValue(mbc.LowGain);
            knbMBCMidThreshold.setValue(mbc.MidThreshold);
            knbMBCMidRatio.setValue(mbc.MidRatio);
            knbMBCMidGain.setValue(mbc.MidGain);
            knbMBCHighThreshold.setValue(mbc.HighThreshold);
            knbMBCHighRatio.setValue(mbc.HighRatio);
            knbMBCHighGain.setValue(mbc.HighGain);
        }
        else if (modIdx == 11) // EQ
        {
            updateModularEQTileVisibility(slotIdx);
        }
        else if (modIdx == 12) // Clipper
        {
            local clp = slotStates[slotIdx].clipper;
            knbClipperGain.setValue(clp.Gain);
            knbClipperCeiling.setValue(clp.Ceiling);
            knbClipperOutput.setValue(clp.OutputGain);
            knbClipperMix.setValue(clp.Mix);
        }

        isUpdatingUI = false;
    }

    // ==========================================
    // 7. PANEL SWITCHER & SLOT SELECTION
    // ==========================================
    inline function updateSlotButtonText(slotIdx)
    {
        local mod = slotStates[slotIdx].module;
        local name = moduleNames[mod];
        btnSlots[slotIdx].set("text", (slotIdx + 1) + ": " + name);
    }

    inline function showModulePanel(modIdx)
    {
        for (p in modulePanels)
        {
            if (p != 0)
                p.set("visible", false);
        }
        if (pnlPreEQ != 0) pnlPreEQ.set("visible", false);
        if (pnlPostEQ != 0) pnlPostEQ.set("visible", false);

        if (modIdx >= 0 && modIdx < modulePanels.length)
        {
            local activePanel = modulePanels[modIdx];
            if (activePanel != 0)
                activePanel.set("visible", true);
        }
    }

    inline function selectSlot(slotIdx)
    {
        activeSlot = slotIdx;

        // Radio button behavior for slot buttons
        local i = 0;
        for (i = 0; i < 9; i++)
        {
            btnSlots[i].setValue(i == activeSlot ? 1 : 0);
        }
        if (btnPreEQ != 0) btnPreEQ.setValue(0);
        if (btnPostEQ != 0) btnPostEQ.setValue(0);

        local curMod = slotStates[activeSlot].module;
        if (curMod == 11)
        {
            updateModularEQTileVisibility(activeSlot);
        }
        showModulePanel(curMod);
        syncControlsToSlot(activeSlot, curMod);
        updateModularModeLabels(activeSlot);

        // If this slot is Amp in NAM mode, ensure its model is active in DSP
        if (curMod == 2 && slotStates[activeSlot].amp.Mode == 2.0 && slotStates[activeSlot].amp.namPath != "")
        {
            loadNAMModelFile(slotStates[activeSlot].amp.namPath, slotStates[activeSlot].amp.namName);
        }
    }

    // ==========================================
    // 7.5. AUTOMATIC DELAY COMPENSATION (PDC)
    // ==========================================
    inline function updateDelayCompensation()
    {
        local sr = Engine.getSampleRate();
        if (sr <= 0.0) sr = 44100.0;

        local totalLatencySamples = 0;

        if (isDelayCompEnabled)
        {
            // 1. Sample Pre-Transient (~20ms recorded pick scrape before transient peak)
            totalLatencySamples += Math.round(sr * 0.020);

            // 2. Master Transpose (enabled via button)
            if (btnTranspose != 0 && btnTranspose.getValue() > 0.5)
            {
                totalLatencySamples += Math.round(sr * 0.02125); // Signalsmith Stretch interval
            }

            // 2b. Master Octave (enabled via button)
            if (btnOctave != 0 && btnOctave.getValue() > 0.5)
            {
                totalLatencySamples += Math.round(sr * 0.02125); // Signalsmith Stretch interval
            }

            // 3. Modular Slots (check each slot for active Pitch Shifter)
            local s = 0;
            for (s = 0; s < 9; s++)
            {
                if (!slotBypassed[s] && slotStates[s].module == 8) // Pitch Shifter
                {
                    local ps = slotStates[s].pitchshifter;
                    if (Math.abs(ps.Pitch) >= 0.01 && ps.Mix > 0.001)
                    {
                        if (ps.Algorithm == 0.0) // Spectral HQ
                        {
                            totalLatencySamples += Math.round(sr * 0.025); // 25ms
                        }
                        else if (ps.Algorithm == 1.0) // Spectral Fast
                        {
                            totalLatencySamples += Math.round(sr * 0.011); // 11ms
                        }
                        // Algorithm 2: Granular Low-Latency (0ms FFT latency)
                    }
                }
            }
        }

        // Report to DAW Plugin Delay Compensation (PDC) engine
        Engine.setLatencySamples(totalLatencySamples);

        // Update UI
        if (btnDelayComp != 0)
        {
            btnDelayComp.setValue(isDelayCompEnabled ? 1 : 0);
            btnDelayComp.set("text", isDelayCompEnabled ? "PDC: Playback" : "PDC: Live");
        }

        if (lblDelayCompStatus != 0)
        {
            local ms = Math.round((totalLatencySamples / sr) * 1000.0);
            lblDelayCompStatus.set("text", isDelayCompEnabled ? (ms + " ms") : "0 ms");
        }
    }

    inline function onBtnDelayComp(c, v)
    {
        isDelayCompEnabled = (v > 0.5);
        updateDelayCompensation();
    }

    if (btnDelayComp != 0)
        btnDelayComp.setControlCallback(onBtnDelayComp);

    // ==========================================
    // 8. COMBOBOX & SLOT BUTTON CALLBACKS
    // ==========================================
    inline function handleSlotChange(slotIdx, value)
    {
        local newMod = value - 1; // 1-based in HISE: 1=Empty, 2=Overdrive, ...
        if (newMod < 0) newMod = 0;
        if (newMod > 12) newMod = 12;

        slotStates[slotIdx].module = newMod;

        // Send Module to C++ DSP processor
        setFXParam(fxSlots[slotIdx], "Module", newMod);

        // Manage slot processor and slotEQ bypass
        if (slotBypassed[slotIdx])
        {
            if (fxSlots[slotIdx] != 0) fxSlots[slotIdx].setBypassed(true);
            if (slotEQs[slotIdx] != 0) slotEQs[slotIdx].setBypassed(true);
        }
        else
        {
            if (fxSlots[slotIdx] != 0) fxSlots[slotIdx].setBypassed(false);
            if (slotEQs[slotIdx] != 0) slotEQs[slotIdx].setBypassed(newMod != 11);
        }

        // Push slot's memorized settings for this module to C++
        pushSlotParamsToDSP(slotIdx, newMod);

        // Update button text
        updateSlotButtonText(slotIdx);

        // If this slot is currently being inspected, update panel & knobs
        if (slotIdx == activeSlot)
        {
            if (newMod == 11)
            {
                updateModularEQTileVisibility(slotIdx);
            }
            showModulePanel(newMod);
            syncControlsToSlot(slotIdx, newMod);
        }

        if (newMod == 2 && slotStates[slotIdx].amp.Mode == 2.0 && slotStates[slotIdx].amp.namPath != "")
        {
            loadNAMModelFile(slotStates[slotIdx].amp.namPath, slotStates[slotIdx].amp.namName);
        }

        if (newMod == 3)
        {
            local asp = Synth.getAudioSampleProcessor("modularSlot" + slotIdx);
            if (asp != 0)
            {
                if (slotStates[slotIdx].cab.cabAPath != "")
                {
                    local irSlotA = asp.getAudioFile(0);
                    if (irSlotA != 0)
                        irSlotA.loadFile(slotStates[slotIdx].cab.cabAPath);
                }
                if (slotStates[slotIdx].cab.cabBPath != "")
                {
                    local irSlotB = asp.getAudioFile(1);
                    if (irSlotB != 0)
                        irSlotB.loadFile(slotStates[slotIdx].cab.cabBPath);
                }
            }
        }

        updateDelayCompensation();
    }

    // Connect Slot Buttons & Combos
    inline function onBtnSlot0(c, v) { if (v) selectSlot(0); else c.setValue(1); }
    inline function onBtnSlot1(c, v) { if (v) selectSlot(1); else c.setValue(1); }
    inline function onBtnSlot2(c, v) { if (v) selectSlot(2); else c.setValue(1); }
    inline function onBtnSlot3(c, v) { if (v) selectSlot(3); else c.setValue(1); }
    inline function onBtnSlot4(c, v) { if (v) selectSlot(4); else c.setValue(1); }
    inline function onBtnSlot5(c, v) { if (v) selectSlot(5); else c.setValue(1); }
    inline function onBtnSlot6(c, v) { if (v) selectSlot(6); else c.setValue(1); }
    inline function onBtnSlot7(c, v) { if (v) selectSlot(7); else c.setValue(1); }
    inline function onBtnSlot8(c, v) { if (v) selectSlot(8); else c.setValue(1); }

    btnSlots[0].setControlCallback(onBtnSlot0);
    btnSlots[1].setControlCallback(onBtnSlot1);
    btnSlots[2].setControlCallback(onBtnSlot2);
    btnSlots[3].setControlCallback(onBtnSlot3);
    btnSlots[4].setControlCallback(onBtnSlot4);
    btnSlots[5].setControlCallback(onBtnSlot5);
    btnSlots[6].setControlCallback(onBtnSlot6);
    btnSlots[7].setControlCallback(onBtnSlot7);
    btnSlots[8].setControlCallback(onBtnSlot8);

    inline function onCmbSlot0(c, v) { handleSlotChange(0, v); }
    inline function onCmbSlot1(c, v) { handleSlotChange(1, v); }
    inline function onCmbSlot2(c, v) { handleSlotChange(2, v); }
    inline function onCmbSlot3(c, v) { handleSlotChange(3, v); }
    inline function onCmbSlot4(c, v) { handleSlotChange(4, v); }
    inline function onCmbSlot5(c, v) { handleSlotChange(5, v); }
    inline function onCmbSlot6(c, v) { handleSlotChange(6, v); }
    inline function onCmbSlot7(c, v) { handleSlotChange(7, v); }
    inline function onCmbSlot8(c, v) { handleSlotChange(8, v); }

    cmbSlots[0].setControlCallback(onCmbSlot0);
    cmbSlots[1].setControlCallback(onCmbSlot1);
    cmbSlots[2].setControlCallback(onCmbSlot2);
    cmbSlots[3].setControlCallback(onCmbSlot3);
    cmbSlots[4].setControlCallback(onCmbSlot4);
    cmbSlots[5].setControlCallback(onCmbSlot5);
    cmbSlots[6].setControlCallback(onCmbSlot6);
    cmbSlots[7].setControlCallback(onCmbSlot7);
    cmbSlots[8].setControlCallback(onCmbSlot8);

    inline function setSlotBypassed(slotIdx, isBypassed)
    {
        slotBypassed[slotIdx] = isBypassed ? true : false;

        if (fxSlots[slotIdx] != 0)
            fxSlots[slotIdx].setBypassed(slotBypassed[slotIdx]);

        if (slotEQs[slotIdx] != 0)
            slotEQs[slotIdx].setBypassed(slotBypassed[slotIdx] || (slotStates[slotIdx].module != 11));

        if (btnBypassSlots[slotIdx] != 0)
        {
            btnBypassSlots[slotIdx].setValue(slotBypassed[slotIdx] ? 1 : 0);
            btnBypassSlots[slotIdx].set("text", slotBypassed[slotIdx] ? "Bypassed" : "Active");
        }

        updateDelayCompensation();
    }

    inline function onBtnBypassSlot0(c, v) { setSlotBypassed(0, v > 0.5); }
    inline function onBtnBypassSlot1(c, v) { setSlotBypassed(1, v > 0.5); }
    inline function onBtnBypassSlot2(c, v) { setSlotBypassed(2, v > 0.5); }
    inline function onBtnBypassSlot3(c, v) { setSlotBypassed(3, v > 0.5); }
    inline function onBtnBypassSlot4(c, v) { setSlotBypassed(4, v > 0.5); }
    inline function onBtnBypassSlot5(c, v) { setSlotBypassed(5, v > 0.5); }
    inline function onBtnBypassSlot6(c, v) { setSlotBypassed(6, v > 0.5); }
    inline function onBtnBypassSlot7(c, v) { setSlotBypassed(7, v > 0.5); }
    inline function onBtnBypassSlot8(c, v) { setSlotBypassed(8, v > 0.5); }

    if (btnBypassSlots[0] != 0) btnBypassSlots[0].setControlCallback(onBtnBypassSlot0);
    if (btnBypassSlots[1] != 0) btnBypassSlots[1].setControlCallback(onBtnBypassSlot1);
    if (btnBypassSlots[2] != 0) btnBypassSlots[2].setControlCallback(onBtnBypassSlot2);
    if (btnBypassSlots[3] != 0) btnBypassSlots[3].setControlCallback(onBtnBypassSlot3);
    if (btnBypassSlots[4] != 0) btnBypassSlots[4].setControlCallback(onBtnBypassSlot4);
    if (btnBypassSlots[5] != 0) btnBypassSlots[5].setControlCallback(onBtnBypassSlot5);
    if (btnBypassSlots[6] != 0) btnBypassSlots[6].setControlCallback(onBtnBypassSlot6);
    if (btnBypassSlots[7] != 0) btnBypassSlots[7].setControlCallback(onBtnBypassSlot7);
    if (btnBypassSlots[8] != 0) btnBypassSlots[8].setControlCallback(onBtnBypassSlot8);

    // ==========================================
    // 9. KNOB PARAMETER CALLBACKS (ROUTED TO ACTIVE SLOT)
    // ==========================================

    // Overdrive
    inline function onOverdriveMode(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].overdrive.Mode = v; setFXParam(fxSlots[activeSlot], "ODMode", v);  updateModularModeLabels(activeSlot); }
    inline function onOverdriveDrive(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].overdrive.Drive = v; setFXParam(fxSlots[activeSlot], "ODDrive", v); }
    inline function onOverdriveTone(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].overdrive.Tone = v; setFXParam(fxSlots[activeSlot], "ODTone", v); }
    inline function onOverdriveFoldAmount(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].overdrive.FoldAmount = v; setFXParam(fxSlots[activeSlot], "ODFoldAmount", v); }
    inline function onOverdriveBits(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].overdrive.Bits = v; setFXParam(fxSlots[activeSlot], "ODBits", v); }
    inline function onOverdriveSRReduction(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].overdrive.SRReduction = v; setFXParam(fxSlots[activeSlot], "ODSRReduction", v); }
    inline function onOverdriveCircuitBend(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].overdrive.CircuitBend = v; setFXParam(fxSlots[activeSlot], "ODCircuitBend", v); }
    inline function onOverdriveMix(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].overdrive.Mix = v; setFXParam(fxSlots[activeSlot], "ODMix", v); }
    inline function onOverdriveOutputGain(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].overdrive.OutputGain = v; setFXParam(fxSlots[activeSlot], "ODOutputGain", v); }

    knbOverdriveMode.setControlCallback(onOverdriveMode);
    knbOverdriveDrive.setControlCallback(onOverdriveDrive);
    knbOverdriveTone.setControlCallback(onOverdriveTone);
    knbOverdriveFoldAmount.setControlCallback(onOverdriveFoldAmount);
    knbOverdriveBits.setControlCallback(onOverdriveBits);
    knbOverdriveSRReduction.setControlCallback(onOverdriveSRReduction);
    knbOverdriveCircuitBend.setControlCallback(onOverdriveCircuitBend);
    knbOverdriveMix.setControlCallback(onOverdriveMix);
    knbOverdriveOutputGain.setControlCallback(onOverdriveOutputGain);

    // Amp
    inline function onAmpMode(c, v)
    {
        if (isUpdatingUI) return;
        slotStates[activeSlot].amp.Mode = v;
        setFXParam(fxSlots[activeSlot], "AmpMode", v);
        updateModularModeLabels(activeSlot);

        if (v == 2.0)
        {
            if (slotStates[activeSlot].amp.namPath != "")
            {
                loadNAMModelFile(slotStates[activeSlot].amp.namPath, slotStates[activeSlot].amp.namName);
            }
            else
            {
                var defaultModel = FileSystem.getFolder(FileSystem.Samples).getChildFile("NAM_Profiles/SinMix Soldano SLO100.nam");
                if (defaultModel.isFile())
                {
                    loadNAMModelFile(defaultModel.toString(0), "SinMix Soldano SLO100.nam");
                }
            }
        }
    }
    inline function onAmpInput(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].amp.InputGain = v; setFXParam(fxSlots[activeSlot], "AmpInputGain", v); }
    inline function onAmpLow(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].amp.Low = v; setFXParam(fxSlots[activeSlot], "AmpLow", v); }
    inline function onAmpMid(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].amp.Mid = v; setFXParam(fxSlots[activeSlot], "AmpMid", v); }
    inline function onAmpHigh(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].amp.High = v; setFXParam(fxSlots[activeSlot], "AmpHigh", v); }
    inline function onAmpPresence(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].amp.Presence = v; setFXParam(fxSlots[activeSlot], "AmpPresence", v); }
    inline function onAmpOutput(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].amp.OutputGain = v; setFXParam(fxSlots[activeSlot], "AmpOutputGain", v); }
    inline function onAmpSlim(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].amp.Slim = v; setFXParam(fxSlots[activeSlot], "AmpSlim", v); }
    inline function onAmpCleanToneStackMode(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].amp.CleanToneStackMode = v - 1.0; setFXParam(fxSlots[activeSlot], "AmpCleanToneStackMode", v - 1.0); }
    inline function onAmpDirtyToneStackMode(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].amp.DirtyToneStackMode = v - 1.0; setFXParam(fxSlots[activeSlot], "AmpDirtyToneStackMode", v - 1.0); }
    inline function onAmpDirtyDistortionMode(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].amp.DistortionMode = v - 1.0; setFXParam(fxSlots[activeSlot], "AmpDistortionMode", v - 1.0); }

    knbAmpMode.setControlCallback(onAmpMode);
    knbAmpInput.setControlCallback(onAmpInput);
    knbAmpLow.setControlCallback(onAmpLow);
    knbAmpMid.setControlCallback(onAmpMid);
    knbAmpHigh.setControlCallback(onAmpHigh);
    knbAmpPresence.setControlCallback(onAmpPresence);
    knbAmpOutput.setControlCallback(onAmpOutput);
    if (knbAmpSlim != 0) knbAmpSlim.setControlCallback(onAmpSlim);
    cmbAmpCleanToneStackMode.setControlCallback(onAmpCleanToneStackMode);
    cmbAmpDirtyToneStackMode.setControlCallback(onAmpDirtyToneStackMode);
    cmbAmpDirtyDistortionMode.setControlCallback(onAmpDirtyDistortionMode);

    // Cab
    inline function onCabMix(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].cab.Mix = v; setFXParam(fxSlots[activeSlot], "CabMix", v); }
    inline function onCabAGain(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].cab.CabAGain = v; setFXParam(fxSlots[activeSlot], "CabAGain", v); }
    inline function onCabAPan(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].cab.CabAPan = v; setFXParam(fxSlots[activeSlot], "CabAPan", v); }
    inline function onCabAAxis(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].cab.CabAAxis = v; setFXParam(fxSlots[activeSlot], "CabAAxis", v); }
    inline function onCabADistance(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].cab.CabADistance = v; setFXParam(fxSlots[activeSlot], "CabADistance", v); }
    inline function onCabADelay(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].cab.CabADelay = v; setFXParam(fxSlots[activeSlot], "CabADelay", v); }
    inline function onCabBGain(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].cab.CabBGain = v; setFXParam(fxSlots[activeSlot], "CabBGain", v); }
    inline function onCabBPan(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].cab.CabBPan = v; setFXParam(fxSlots[activeSlot], "CabBPan", v); }
    inline function onCabBAxis(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].cab.CabBAxis = v; setFXParam(fxSlots[activeSlot], "CabBAxis", v); }
    inline function onCabBDistance(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].cab.CabBDistance = v; setFXParam(fxSlots[activeSlot], "CabBDistance", v); }
    inline function onCabBDelay(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].cab.CabBDelay = v; setFXParam(fxSlots[activeSlot], "CabBDelay", v); }

    knbCabMix.setControlCallback(onCabMix);
    knbCabAGain.setControlCallback(onCabAGain);
    knbCabAPan.setControlCallback(onCabAPan);
    knbCabAAxis.setControlCallback(onCabAAxis);
    knbCabADistance.setControlCallback(onCabADistance);
    knbCabADelay.setControlCallback(onCabADelay);
    knbCabBGain.setControlCallback(onCabBGain);
    knbCabBPan.setControlCallback(onCabBPan);
    knbCabBAxis.setControlCallback(onCabBAxis);
    knbCabBDistance.setControlCallback(onCabBDistance);
    knbCabBDelay.setControlCallback(onCabBDelay);

    // Reverb
    inline function onReverbMode(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].reverb.ReverbMode = v; setFXParam(fxSlots[activeSlot], "ReverbMode", v);  updateModularModeLabels(activeSlot); }
    inline function onReverbMix(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].reverb.Mix = v; setFXParam(fxSlots[activeSlot], "ReverbMix", v); }
    inline function onReverbPreDelay(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].reverb.PreDelay = v; setFXParam(fxSlots[activeSlot], "ReverbPreDelay", v); }
    inline function onReverbRoomSize(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].reverb.RoomSize = v; setFXParam(fxSlots[activeSlot], "ReverbRoomSize", v); }
    inline function onReverbDecay(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].reverb.Decay = v; setFXParam(fxSlots[activeSlot], "ReverbDecay", v); }
    inline function onReverbDampingFrequency(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].reverb.DampingFrequency = v; setFXParam(fxSlots[activeSlot], "ReverbDampingFrequency", v); }
    inline function onReverbChorusDepth(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].reverb.ChorusDepth = v; setFXParam(fxSlots[activeSlot], "ReverbChorusDepth", v); }

    knbReverbMode.setControlCallback(onReverbMode);
    knbReverbMix.setControlCallback(onReverbMix);
    knbReverbPreDelay.setControlCallback(onReverbPreDelay);
    knbReverbRoomSize.setControlCallback(onReverbRoomSize);
    knbReverbDecay.setControlCallback(onReverbDecay);
    knbReverbDampingFrequency.setControlCallback(onReverbDampingFrequency);
    knbReverbChorusDepth.setControlCallback(onReverbChorusDepth);

    // Delay
    const var delayNoteNames = [
        "1/32T", "1/32", "1/16T", "1/32D",
        "1/16",  "1/8T", "1/16D", "1/8",
        "1/4T",  "1/8D", "1/4",   "1/2T",
        "1/4D",  "1/2",  "1/1T",  "1/2D",
        "1/1",   "1/1D"
    ];
    const var delayNoteBeats = [
        1.0 / 12.0, 0.125, 1.0 / 6.0, 0.1875,
        0.25,       1.0 / 3.0, 0.375, 0.5,
        2.0 / 3.0,  0.75,  1.0,       4.0 / 3.0,
        1.5,        2.0,   8.0 / 3.0, 3.0,
        4.0,        6.0
    ];

    inline function applySyncedDelayTime(slotIdx)
    {
        local d = slotStates[slotIdx].delay;
        local bpm = (isDefined(d.DelayBPM) && d.DelayBPM >= 20.0 && d.DelayBPM <= 400.0) ? d.DelayBPM : 120.0;
        local idx = isDefined(d.DelayNoteIndex) ? Math.round(d.DelayNoteIndex) : 10;
        if (idx < 0) idx = 0;
        if (idx >= delayNoteBeats.length) idx = delayNoteBeats.length - 1;

        local sec = (60.0 / bpm) * delayNoteBeats[idx];
        if (sec < 0.05) sec = 0.05;
        if (sec > 2.0) sec = 2.0;

        d.DelayTime = sec;
        setFXParam(fxSlots[slotIdx], "DelayTime", sec);
        if (slotIdx == activeSlot && lblDelayNoteValue != 0)
            lblDelayNoteValue.set("text", delayNoteNames[idx]);
    }

    inline function onBtnDelayTempoSync(c, v)
    {
        if (isUpdatingUI) return;
        local isSync = (v > 0.5);
        slotStates[activeSlot].delay.DelayTempoSync = isSync ? 1 : 0;
        c.set("text", isSync ? "Time: Sync" : "Time: Free");
        if (knbDelayDelayTime != 0) knbDelayDelayTime.set("visible", !isSync);
        if (knbDelayNote != 0) knbDelayNote.set("visible", isSync);
        if (lblDelayNoteValue != 0) lblDelayNoteValue.set("visible", isSync);

        if (isSync)
            applySyncedDelayTime(activeSlot);
        else
            setFXParam(fxSlots[activeSlot], "DelayTime", slotStates[activeSlot].delay.DelayTime);
    }

    inline function onDelayNote(c, v)
    {
        if (isUpdatingUI) return;
        slotStates[activeSlot].delay.DelayNoteIndex = Math.round(v);
        if (slotStates[activeSlot].delay.DelayTempoSync > 0.5)
            applySyncedDelayTime(activeSlot);
        else if (lblDelayNoteValue != 0)
        {
            local idx = Math.round(v);
            lblDelayNoteValue.set("text", (idx >= 0 && idx < delayNoteNames.length) ? delayNoteNames[idx] : "");
        }
    }

    inline function onDelayTempo(c, v)
    {
        local parsed = parseFloat(c.get("text"));
        if (!isDefined(parsed) || parsed < 20.0 || parsed > 400.0)
            parsed = 120.0;
        c.set("text", "" + Math.round(parsed));
        slotStates[activeSlot].delay.DelayBPM = parsed;
        if (slotStates[activeSlot].delay.DelayTempoSync > 0.5)
            applySyncedDelayTime(activeSlot);
    }

    inline function onDelayMode(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].delay.DelayMode = v; setFXParam(fxSlots[activeSlot], "DelayMode", v);  updateModularModeLabels(activeSlot); }
    inline function onDelayMix(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].delay.Mix = v; setFXParam(fxSlots[activeSlot], "DelayMix", v); }
    inline function onDelayDelayTime(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].delay.DelayTime = v; setFXParam(fxSlots[activeSlot], "DelayTime", v); }
    inline function onDelayFeedback(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].delay.Feedback = v; setFXParam(fxSlots[activeSlot], "DelayFeedback", v); }
    inline function onDelayDamping(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].delay.Damping = v; setFXParam(fxSlots[activeSlot], "DelayDamping", v); }
    inline function onDelayModulation(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].delay.Modulation = v; setFXParam(fxSlots[activeSlot], "DelayModulation", v); }
    inline function onDelayStereoWidth(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].delay.StereoWidth = v; setFXParam(fxSlots[activeSlot], "DelayStereoWidth", v); }

    knbDelayMode.setControlCallback(onDelayMode);
    knbDelayMix.setControlCallback(onDelayMix);
    knbDelayDelayTime.setControlCallback(onDelayDelayTime);
    knbDelayFeedback.setControlCallback(onDelayFeedback);
    knbDelayDamping.setControlCallback(onDelayDamping);
    knbDelayModulation.setControlCallback(onDelayModulation);
    knbDelayStereoWidth.setControlCallback(onDelayStereoWidth);
    if (btnDelayTempoSync != 0) btnDelayTempoSync.setControlCallback(onBtnDelayTempoSync);
    if (knbDelayNote != 0) knbDelayNote.setControlCallback(onDelayNote);
    if (lblDelayTempo != 0) lblDelayTempo.setControlCallback(onDelayTempo);

    // Chorus
    inline function onChorusMix(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].chorus.ChorusMix = v; setFXParam(fxSlots[activeSlot], "ChorusMix", v); }
    inline function onChorusVoices(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].chorus.ChorusVoices = v; setFXParam(fxSlots[activeSlot], "ChorusVoices", v); }
    inline function onChorusRate(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].chorus.ChorusRate = v; setFXParam(fxSlots[activeSlot], "ChorusRate", v); }
    inline function onChorusDepth(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].chorus.ChorusDepth = v; setFXParam(fxSlots[activeSlot], "ChorusDepth", v); }
    inline function onChorusFeedback(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].chorus.ChorusFeedback = v; setFXParam(fxSlots[activeSlot], "ChorusFeedback", v); }
    inline function onChorusDelayTime(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].chorus.ChorusDelayTime = v; setFXParam(fxSlots[activeSlot], "ChorusDelayTime", v); }
    inline function onChorusTone(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].chorus.ChorusTone = v; setFXParam(fxSlots[activeSlot], "ChorusTone", v); }

    knbChorusMix.setControlCallback(onChorusMix);
    knbChorusVoices.setControlCallback(onChorusVoices);
    knbChorusRate.setControlCallback(onChorusRate);
    knbChorusDepth.setControlCallback(onChorusDepth);
    knbChorusFeedback.setControlCallback(onChorusFeedback);
    knbChorusDelayTime.setControlCallback(onChorusDelayTime);
    knbChorusTone.setControlCallback(onChorusTone);

    // Ringmod
    inline function onRingmodMode(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].ringmod.RingmodMode = v; setFXParam(fxSlots[activeSlot], "RingmodMode", v);  updateModularModeLabels(activeSlot); }
    inline function onRingmodMix(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].ringmod.RingmodMix = v; setFXParam(fxSlots[activeSlot], "RingmodMix", v); }
    inline function onRingmodFrequency(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].ringmod.RingmodFrequency = v; setFXParam(fxSlots[activeSlot], "RingmodFrequency", v); }
    inline function onRingmodDepth(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].ringmod.RingmodDepth = v; setFXParam(fxSlots[activeSlot], "RingmodDepth", v); }
    inline function onRingmodLFORate(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].ringmod.RingmodLFORate = v; setFXParam(fxSlots[activeSlot], "RingmodLFORate", v); }
    inline function onRingmodLFODepth(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].ringmod.RingmodLFODepth = v; setFXParam(fxSlots[activeSlot], "RingmodLFODepth", v); }
    inline function onRingmodFilterFrequency(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].ringmod.RingmodFilterFrequency = v; setFXParam(fxSlots[activeSlot], "RingmodFilterFrequency", v); }

    knbRingmodMode.setControlCallback(onRingmodMode);
    knbRingmodMix.setControlCallback(onRingmodMix);
    knbRingmodFrequency.setControlCallback(onRingmodFrequency);
    knbRingmodDepth.setControlCallback(onRingmodDepth);
    knbRingmodLFORate.setControlCallback(onRingmodLFORate);
    knbRingmodLFODepth.setControlCallback(onRingmodLFODepth);
    knbRingmodFilterFrequency.setControlCallback(onRingmodFilterFrequency);

    // Pitch Shifter
    inline function onPitchShiftPitch(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].pitchshifter.Pitch = v; setFXParam(fxSlots[activeSlot], "PitchShiftPitch", v); updateDelayCompensation(); }
    inline function onPitchShiftMix(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].pitchshifter.Mix = v; setFXParam(fxSlots[activeSlot], "PitchShiftMix", v); updateDelayCompensation(); }
    inline function onPitchShiftAlgorithm(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].pitchshifter.Algorithm = v; setFXParam(fxSlots[activeSlot], "PitchShiftAlgorithm", v); updateDelayCompensation();  updateModularModeLabels(activeSlot); }

    if (knbPitchShiftPitch != 0) knbPitchShiftPitch.setControlCallback(onPitchShiftPitch);
    if (knbPitchShiftMix != 0) knbPitchShiftMix.setControlCallback(onPitchShiftMix);
    if (knbPitchShiftAlgorithm != 0) knbPitchShiftAlgorithm.setControlCallback(onPitchShiftAlgorithm);

    // Compressor
    inline function onCompThreshold(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].compressor.Threshold = v; setFXParam(fxSlots[activeSlot], "CompThreshold", v); }
    inline function onCompRatio(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].compressor.Ratio = v; setFXParam(fxSlots[activeSlot], "CompRatio", v); }
    inline function onCompAttack(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].compressor.Attack = v; setFXParam(fxSlots[activeSlot], "CompAttack", v); }
    inline function onCompRelease(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].compressor.Release = v; setFXParam(fxSlots[activeSlot], "CompRelease", v); }
    inline function onCompOutput(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].compressor.OutputGain = v; setFXParam(fxSlots[activeSlot], "CompOutputGain", v); }
    inline function onCompMix(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].compressor.Mix = v; setFXParam(fxSlots[activeSlot], "CompMix", v); }

    if (knbCompThreshold != 0) knbCompThreshold.setControlCallback(onCompThreshold);
    if (knbCompRatio != 0) knbCompRatio.setControlCallback(onCompRatio);
    if (knbCompAttack != 0) knbCompAttack.setControlCallback(onCompAttack);
    if (knbCompRelease != 0) knbCompRelease.setControlCallback(onCompRelease);
    if (knbCompOutput != 0) knbCompOutput.setControlCallback(onCompOutput);
    if (knbCompMix != 0) knbCompMix.setControlCallback(onCompMix);

    // Multiband Compressor
    inline function onMBCLowXOver(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.LowXOver = v; setFXParam(fxSlots[activeSlot], "MBCLowXOver", v); }
    inline function onMBCHighXOver(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.HighXOver = v; setFXParam(fxSlots[activeSlot], "MBCHighXOver", v); }
    inline function onMBCAttack(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.Attack = v; setFXParam(fxSlots[activeSlot], "MBCAttack", v); }
    inline function onMBCRelease(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.Release = v; setFXParam(fxSlots[activeSlot], "MBCRelease", v); }
    inline function onMBCMix(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.Mix = v; setFXParam(fxSlots[activeSlot], "MBCMix", v); }

    inline function onMBCLowThreshold(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.LowThreshold = v; setFXParam(fxSlots[activeSlot], "MBCLowThreshold", v); }
    inline function onMBCLowRatio(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.LowRatio = v; setFXParam(fxSlots[activeSlot], "MBCLowRatio", v); }
    inline function onMBCLowGain(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.LowGain = v; setFXParam(fxSlots[activeSlot], "MBCLowGain", v); }

    inline function onMBCMidThreshold(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.MidThreshold = v; setFXParam(fxSlots[activeSlot], "MBCMidThreshold", v); }
    inline function onMBCMidRatio(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.MidRatio = v; setFXParam(fxSlots[activeSlot], "MBCMidRatio", v); }
    inline function onMBCMidGain(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.MidGain = v; setFXParam(fxSlots[activeSlot], "MBCMidGain", v); }

    inline function onMBCHighThreshold(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.HighThreshold = v; setFXParam(fxSlots[activeSlot], "MBCHighThreshold", v); }
    inline function onMBCHighRatio(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.HighRatio = v; setFXParam(fxSlots[activeSlot], "MBCHighRatio", v); }
    inline function onMBCHighGain(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].multiband.HighGain = v; setFXParam(fxSlots[activeSlot], "MBCHighGain", v); }

    if (knbMBCLowXOver != 0) knbMBCLowXOver.setControlCallback(onMBCLowXOver);
    if (knbMBCHighXOver != 0) knbMBCHighXOver.setControlCallback(onMBCHighXOver);
    if (knbMBCAttack != 0) knbMBCAttack.setControlCallback(onMBCAttack);
    if (knbMBCRelease != 0) knbMBCRelease.setControlCallback(onMBCRelease);
    if (knbMBCMix != 0) knbMBCMix.setControlCallback(onMBCMix);

    if (knbMBCLowThreshold != 0) knbMBCLowThreshold.setControlCallback(onMBCLowThreshold);
    if (knbMBCLowRatio != 0) knbMBCLowRatio.setControlCallback(onMBCLowRatio);
    if (knbMBCLowGain != 0) knbMBCLowGain.setControlCallback(onMBCLowGain);

    if (knbMBCMidThreshold != 0) knbMBCMidThreshold.setControlCallback(onMBCMidThreshold);
    if (knbMBCMidRatio != 0) knbMBCMidRatio.setControlCallback(onMBCMidRatio);
    if (knbMBCMidGain != 0) knbMBCMidGain.setControlCallback(onMBCMidGain);

    if (knbMBCHighThreshold != 0) knbMBCHighThreshold.setControlCallback(onMBCHighThreshold);
    if (knbMBCHighRatio != 0) knbMBCHighRatio.setControlCallback(onMBCHighRatio);
    if (knbMBCHighGain != 0) knbMBCHighGain.setControlCallback(onMBCHighGain);

    // Clipper
    inline function onClipperGain(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].clipper.Gain = v; setFXParam(fxSlots[activeSlot], "ClipperGain", v); }
    inline function onClipperCeiling(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].clipper.Ceiling = v; setFXParam(fxSlots[activeSlot], "ClipperCeiling", v); }
    inline function onClipperOutput(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].clipper.OutputGain = v; setFXParam(fxSlots[activeSlot], "ClipperOutputGain", v); }
    inline function onClipperMix(c, v) { if (isUpdatingUI) return; slotStates[activeSlot].clipper.Mix = v; setFXParam(fxSlots[activeSlot], "ClipperMix", v); }

    if (knbClipperGain != 0) knbClipperGain.setControlCallback(onClipperGain);
    if (knbClipperCeiling != 0) knbClipperCeiling.setControlCallback(onClipperCeiling);
    if (knbClipperOutput != 0) knbClipperOutput.setControlCallback(onClipperOutput);
    if (knbClipperMix != 0) knbClipperMix.setControlCallback(onClipperMix);

    // ==========================================
    // 10. PRE-FX CONTROLS
    // ==========================================
    inline function onGateThreshold(c, v) { setFXParam(fxGate, "Threshold", v); }
    inline function onGateAttack(c, v) { setFXParam(fxGate, "Attack", v); }
    inline function onGateRelease(c, v) { setFXParam(fxGate, "Release", v); }
    inline function onBtnTranspose(c, v)
    {
        c.set("text", v ? "On" : "BP");
        if (fxTranspose != 0)
            fxTranspose.setBypassed(!v);
        updateDelayCompensation();
    }

    inline function onBtnOctave(c, v)
    {
        c.set("text", v ? "On" : "BP");
        if (fxOctave != 0)
            fxOctave.setBypassed(!v);
        updateDelayCompensation();
    }

    inline function onTranspose(c, v) { 
        local ratio = Math.pow(2.0, v / 12.0);
        setFXParam(fxTranspose, "FreqRatio", ratio); 
    }
    inline function onOctave(c, v) { 
        setFXParam(fxOctave, "Octave", v); 
    }
    inline function onChugStrength(c, v) { setFXParam(fxChug, "Strength", v); }
    inline function onPickStrength(c, v) { setFXParam(fxPick, "Strength", v); }

    knbGateThreshold.setControlCallback(onGateThreshold);
    knbGateAttack.setControlCallback(onGateAttack);
    knbGateRelease.setControlCallback(onGateRelease);
    if (btnTranspose != 0) btnTranspose.setControlCallback(onBtnTranspose);
    if (btnOctave != 0) btnOctave.setControlCallback(onBtnOctave);
    knbTranspose.setControlCallback(onTranspose);
    knbOctave.setControlCallback(onOctave);
    knbChugStrength.setControlCallback(onChugStrength);
    knbPickStrength.setControlCallback(onPickStrength);

    // ==========================================
    // 11. MONO / STEREO OPTIMIZATION
    // ==========================================
    inline function setMonoProcessing(isMono)
    {
        local v = isMono ? 1.0 : 0.0;
        local s = 0;
        for (s = 0; s < 9; s++)
        {
            slotStates[s].amp.Mono = v;
            slotStates[s].overdrive.Mono = v;
            setFXParam(fxSlots[s], "AmpMono", v);
            setFXParam(fxSlots[s], "ODMono", v);
        }
    }

    // ==========================================
    // 12. PRE-EQ & POST-EQ CONTROLS
    // ==========================================
    inline function onBtnBypassPreEQ(c, v)
    {
        if (fxPreEQ != 0)
            fxPreEQ.setBypassed(!v);
    }

    inline function onBtnBypassPostEQ(c, v)
    {
        if (fxPostEQ != 0)
            fxPostEQ.setBypassed(!v);
    }

    const var btnBypassPreEQ = Content.getComponent("btnBypassPreEQ");
    const var btnBypassPostEQ = Content.getComponent("btnBypassPostEQ");
    if (btnBypassPreEQ != 0) btnBypassPreEQ.setControlCallback(onBtnBypassPreEQ);
    if (btnBypassPostEQ != 0) btnBypassPostEQ.setControlCallback(onBtnBypassPostEQ);

    inline function onBtnPreEQ(c, v)
    {
        if (v)
        {
            local i = 0;
            for (i = 0; i < 9; i++) btnSlots[i].setValue(0);
            if (btnPostEQ != 0) btnPostEQ.setValue(0);
            for (p in modulePanels) if (p != 0) p.set("visible", false);
            if (pnlPostEQ != 0) pnlPostEQ.set("visible", false);
            if (pnlPreEQ != 0) pnlPreEQ.set("visible", true);
        }
        else
        {
            c.setValue(1);
        }
    }

    inline function onBtnPostEQ(c, v)
    {
        if (v)
        {
            local i = 0;
            for (i = 0; i < 9; i++) btnSlots[i].setValue(0);
            if (btnPreEQ != 0) btnPreEQ.setValue(0);
            for (p in modulePanels) if (p != 0) p.set("visible", false);
            if (pnlPreEQ != 0) pnlPreEQ.set("visible", false);
            if (pnlPostEQ != 0) pnlPostEQ.set("visible", true);
        }
        else
        {
            c.setValue(1);
        }
    }

    if (btnPreEQ != 0) btnPreEQ.setControlCallback(onBtnPreEQ);
    if (btnPostEQ != 0) btnPostEQ.setControlCallback(onBtnPostEQ);

    // ==========================================
    // 13. PRESET SAVE & LOAD (9-SLOT MODULAR STATE)
    // ==========================================
    const var btnSaveFXPreset = Content.getComponent("btnSaveFXPreset");
    const var btnLoadFXPreset = Content.getComponent("btnLoadFXPreset");
    const var lblFXPresetName = Content.getComponent("lblFXPresetName");

    inline function exportFXState()
    {
        var preset = {};
        preset.slotStates = slotStates;
        preset.slotBypassed = slotBypassed;
        preset.isDelayCompEnabled = isDelayCompEnabled;

        // Save CurveEQ states
        if (fxPreEQ != 0)
            preset.preEQState = fxPreEQ.exportState();
        if (fxPostEQ != 0)
            preset.postEQState = fxPostEQ.exportState();

        local eqIdx = 0;
        var eqStates = [];
        for (eqIdx = 0; eqIdx < 9; eqIdx++)
        {
            if (slotEQs[eqIdx] != 0)
                eqStates[eqIdx] = slotEQs[eqIdx].exportState();
        }
        preset.slotEQStates = eqStates;
        return preset;
    }

    inline function importFXState(preset)
    {
        if (!isDefined(preset))
            return;

        // Restore 9-slot state
        if (isDefined(preset.slotStates))
        {
            slotStates = preset.slotStates;

            local s = 0;
            for (s = 0; s < 9; s++)
            {
                local mod = slotStates[s].module;
                cmbSlots[s].setValue(mod + 1); // 1-based index
                updateSlotButtonText(s);
                pushSlotParamsToDSP(s, mod);

                if (slotEQs[s] != 0)
                {
                    slotEQs[s].setBypassed(slotBypassed[s] || (mod != 11));
                    if (isDefined(preset.slotEQStates) && isDefined(preset.slotEQStates[s]))
                        slotEQs[s].restoreState(preset.slotEQStates[s]);
                }

                if (mod == 2 && slotStates[s].amp.Mode == 2.0 && slotStates[s].amp.namPath != "")
                {
                    loadNAMModelFile(slotStates[s].amp.namPath, slotStates[s].amp.namName);
                }

                if (mod == 3)
                {
                    local asp = Synth.getAudioSampleProcessor("modularSlot" + s);
                    if (asp != 0)
                    {
                        if (slotStates[s].cab.cabAPath != "")
                        {
                            local irA = asp.getAudioFile(0);
                            if (irA != 0)
                                irA.loadFile(slotStates[s].cab.cabAPath);
                        }
                        if (slotStates[s].cab.cabBPath != "")
                        {
                            local irB = asp.getAudioFile(1);
                            if (irB != 0)
                                irB.loadFile(slotStates[s].cab.cabBPath);
                        }
                    }
                }
            }

            if (isDefined(preset.slotBypassed))
            {
                slotBypassed = preset.slotBypassed;
                local bpIdx = 0;
                for (bpIdx = 0; bpIdx < 9; bpIdx++)
                    setSlotBypassed(bpIdx, slotBypassed[bpIdx]);
            }
            else
            {
                local bpIdx2 = 0;
                for (bpIdx2 = 0; bpIdx2 < 9; bpIdx2++)
                    setSlotBypassed(bpIdx2, false);
            }

            selectSlot(activeSlot);
        }

        // Restore CurveEQ states
        if (isDefined(preset.preEQState) && fxPreEQ != 0)
            fxPreEQ.restoreState(preset.preEQState);
        if (isDefined(preset.postEQState) && fxPostEQ != 0)
            fxPostEQ.restoreState(preset.postEQState);

        if (isDefined(preset.isDelayCompEnabled))
            isDelayCompEnabled = preset.isDelayCompEnabled;
        else
            isDelayCompEnabled = true;

        updateDelayCompensation();
    }

    inline function onFileSavePreset(targetFile)
    {
        if (!isDefined(targetFile))
            return;

        var preset = exportFXState();
        var success = targetFile.writeObject(preset);
        if (success)
        {
            if (lblFXPresetName != 0)
                lblFXPresetName.set("text", targetFile.toString(3));
            Console.print("AltarFX: Saved modular preset to " + targetFile.toString(0));
        }
    }

    inline function onFileLoadPreset(file)
    {
        if (!isDefined(file))
            return;

        var preset = file.loadAsObject();
        if (!isDefined(preset))
            return;

        importFXState(preset);

        if (lblFXPresetName != 0)
            lblFXPresetName.set("text", file.toString(3));
        Console.print("AltarFX: Successfully loaded modular preset " + file.toString(3));
    }

    inline function onBtnSaveFXPreset(c, v)
    {
        if (v)
        {
            c.setValue(0);
            FileSystem.browse(FileSystem.getFolder(FileSystem.UserPresets), true, "*.json", onFileSavePreset);
        }
    }

    inline function onBtnLoadFXPreset(c, v)
    {
        if (v)
        {
            c.setValue(0);
            FileSystem.browse(FileSystem.getFolder(FileSystem.UserPresets), false, "*.json", onFileLoadPreset);
        }
    }

    if (btnSaveFXPreset != 0)
        btnSaveFXPreset.setControlCallback(onBtnSaveFXPreset);

    if (btnLoadFXPreset != 0)
        btnLoadFXPreset.setControlCallback(onBtnLoadFXPreset);

    // ==========================================
    // 14. INITIALIZE MODULAR SYSTEM
    // ==========================================
    // Initialize all slot button labels, DSP states, and bypass buttons
    for (var s = 0; s < 9; s++)
    {
        updateSlotButtonText(s);
        setFXParam(fxSlots[s], "Module", 0.0); // Start empty
        if (slotEQs[s] != 0)
            slotEQs[s].setBypassed(true);
        if (btnBypassSlots[s] != 0)
        {
            btnBypassSlots[s].setValue(0);
            btnBypassSlots[s].set("text", "Active");
        }
    }

    if (btnTranspose != 0)
    {
        btnTranspose.setValue(0);
        btnTranspose.set("text", "BP");
    }

    if (btnOctave != 0)
    {
        btnOctave.setValue(0);
        btnOctave.set("text", "BP");
    }

    if (fxTranspose != 0)
        fxTranspose.setBypassed(true);

    if (fxOctave != 0)
        fxOctave.setBypassed(true);

    updateDelayCompensation();

    // ==========================================
    // 15. MODULAR PANEL TITLE & MODE LABELS
    // ==========================================
    const var lblModTitles = [
        Content.getComponent("lblModTitle_Empty"),
        Content.getComponent("lblModTitle_A"),
        Content.getComponent("lblModTitle_B"),
        Content.getComponent("lblModTitle_C"),
        Content.getComponent("lblModTitle_D"),
        Content.getComponent("lblModTitle_E"),
        Content.getComponent("lblModTitle_F"),
        Content.getComponent("lblModTitle_G"),
        Content.getComponent("lblModTitle_PitchShift"),
        Content.getComponent("lblModTitle_Compressor"),
        Content.getComponent("lblModTitle_Multiband"),
        Content.getComponent("lblModTitle_EQ"),
        Content.getComponent("lblModTitle_Clipper")
    ];

    const var lblModModes = [
        Content.getComponent("lblModMode_Empty"),
        Content.getComponent("lblModMode_A"),
        Content.getComponent("lblModMode_B"),
        Content.getComponent("lblModMode_C"),
        Content.getComponent("lblModMode_D"),
        Content.getComponent("lblModMode_E"),
        Content.getComponent("lblModMode_F"),
        Content.getComponent("lblModMode_G"),
        Content.getComponent("lblModMode_PitchShift"),
        Content.getComponent("lblModMode_Compressor"),
        Content.getComponent("lblModMode_Multiband"),
        Content.getComponent("lblModMode_EQ"),
        Content.getComponent("lblModMode_Clipper")
    ];

    const var lblModModePrefixes = [
        Content.getComponent("lblModModePrefix_Empty"),
        Content.getComponent("lblModModePrefix_A"),
        Content.getComponent("lblModModePrefix_B"),
        Content.getComponent("lblModModePrefix_C"),
        Content.getComponent("lblModModePrefix_D"),
        Content.getComponent("lblModModePrefix_E"),
        Content.getComponent("lblModModePrefix_F"),
        Content.getComponent("lblModModePrefix_G"),
        Content.getComponent("lblModModePrefix_PitchShift"),
        Content.getComponent("lblModModePrefix_Compressor"),
        Content.getComponent("lblModModePrefix_Multiband"),
        Content.getComponent("lblModModePrefix_EQ"),
        Content.getComponent("lblModModePrefix_Clipper")
    ];

    const var overdriveModeNames = ["Screamer", "Fuzz", "Rat", "Wavefolder", "Bitcrusher", "Glitch"];
    const var ampModeNames = ["Clean", "Dirty", "NAM"];
    const var reverbModeNames = ["Room", "Hall / Chamber", "Spring", "Ambient", "Shimmer"];
    const var delayModeNames = ["Digital", "Tape", "Ping-Pong"];
    const var ringmodModeNames = ["Sine", "Square", "Saw", "Envelope"];
    const var pitchShiftModeNames = ["Spectral HQ", "Spectral Fast", "Granular"];

    inline function syncModularLabelStyles()
    {
        local masterPanel = modulePanels[0]; // pnlModularEmpty
        local panelProps = ["x", "y", "itemColour", "itemColour2", "bgColour", "textColour", "borderRadius", "borderSize"];
        local masterTitle = lblModTitles[0]; // lblModTitle_Empty
        local masterMode = lblModModes[0];   // lblModMode_Empty
        local masterPrefix = lblModModePrefixes[0]; // lblModModePrefix_Empty
        local props = ["x", "y", "width", "height", "fontName", "fontSize", "textColour", "alignment"];
        local i = 0;

        if (masterPanel != 0)
        {
            for (i = 1; i < modulePanels.length; i++)
            {
                if (modulePanels[i] != 0)
                {
                    for (p in panelProps)
                        modulePanels[i].set(p, masterPanel.get(p));
                    if (i != 11) // keep pnlModularEQ's 1000x198 size for DraggableFilterPanel
                    {
                        modulePanels[i].set("width", masterPanel.get("width"));
                        modulePanels[i].set("height", masterPanel.get("height"));
                    }
                }
            }
        }

        if (masterTitle != 0)
        {
            for (i = 0; i < lblModTitles.length; i++)
            {
                if (lblModTitles[i] != 0 && lblModTitles[i] != masterTitle)
                {
                    for (p in props)
                        lblModTitles[i].set(p, masterTitle.get(p));
                }
            }
        }

        if (masterMode != 0)
        {
            for (i = 0; i < lblModModes.length; i++)
            {
                if (lblModModes[i] != 0 && lblModModes[i] != masterMode)
                {
                    for (p in props)
                        lblModModes[i].set(p, masterMode.get(p));
                }
            }
        }

        if (masterPrefix != 0)
        {
            for (i = 0; i < lblModModePrefixes.length; i++)
            {
                if (lblModModePrefixes[i] != 0 && lblModModePrefixes[i] != masterPrefix)
                {
                    for (p in props)
                        lblModModePrefixes[i].set(p, masterPrefix.get(p));
                }
            }
        }
    }

    const var lbl_knbOverdriveFoldAmount = Content.getComponent("lbl_knbOverdriveFoldAmount");
    const var lbl_knbOverdriveBits = Content.getComponent("lbl_knbOverdriveBits");
    const var lbl_knbOverdriveSRReduction = Content.getComponent("lbl_knbOverdriveSRReduction");
    const var lbl_knbOverdriveCircuitBend = Content.getComponent("lbl_knbOverdriveCircuitBend");
    const var lbl_knbAmpSlim = Content.getComponent("lbl_knbAmpSlim");

    inline function setCompVis(comp, vis)
    {
        if (comp != 0) comp.set("visible", vis);
    }

    inline function updateModularModeLabels(slotIdx)
    {
        local st = slotStates[slotIdx];
        local idx = 0;

        if (lblModModes[1] != 0)
        {
            idx = Math.round(st.overdrive.Mode);
            lblModModes[1].set("text", (idx >= 0 && idx < overdriveModeNames.length) ? overdriveModeNames[idx] : "");
        }
        if (lblModModes[2] != 0)
        {
            idx = Math.round(st.amp.Mode);
            lblModModes[2].set("text", (idx >= 0 && idx < ampModeNames.length) ? ampModeNames[idx] : "");
        }

        // Overdrive mode-specific visibility
        local odMode = Math.round(st.overdrive.Mode);
        local showFold = (odMode == 3);
        local showBits = (odMode == 4 || odMode == 5);
        local showBend = (odMode == 5);
        setCompVis(knbOverdriveFoldAmount, showFold);
        setCompVis(lbl_knbOverdriveFoldAmount, showFold);
        setCompVis(knbOverdriveBits, showBits);
        setCompVis(lbl_knbOverdriveBits, showBits);
        setCompVis(knbOverdriveSRReduction, showBits);
        setCompVis(lbl_knbOverdriveSRReduction, showBits);
        setCompVis(knbOverdriveCircuitBend, showBend);
        setCompVis(lbl_knbOverdriveCircuitBend, showBend);

        // Amp mode-specific visibility (0=Clean, 1=Dirty, 2=NAM)
        local aMode = Math.round(st.amp.Mode);
        setCompVis(cmbAmpCleanToneStackMode, aMode == 0);
        setCompVis(cmbAmpDirtyToneStackMode, aMode == 1);
        setCompVis(cmbAmpDirtyDistortionMode, aMode == 1);
        setCompVis(btnBrowseNAM, aMode == 2);
        setCompVis(lblNAMName, aMode == 2);
        setCompVis(knbAmpSlim, aMode == 2);
        setCompVis(lbl_knbAmpSlim, aMode == 2);
        if (lblModModes[4] != 0)
        {
            idx = Math.round(st.reverb.ReverbMode);
            lblModModes[4].set("text", (idx >= 0 && idx < reverbModeNames.length) ? reverbModeNames[idx] : "");
        }
        if (lblModModes[5] != 0)
        {
            idx = Math.round(st.delay.DelayMode);
            lblModModes[5].set("text", (idx >= 0 && idx < delayModeNames.length) ? delayModeNames[idx] : "");
        }
        if (lblModModes[7] != 0)
        {
            idx = Math.round(st.ringmod.RingmodMode);
            lblModModes[7].set("text", (idx >= 0 && idx < ringmodModeNames.length) ? ringmodModeNames[idx] : "");
        }
        if (lblModModes[8] != 0)
        {
            idx = Math.round(st.pitchshifter.Algorithm);
            lblModModes[8].set("text", (idx >= 0 && idx < pitchShiftModeNames.length) ? pitchShiftModeNames[idx] : "");
        }
    }

    syncModularLabelStyles();

    // Select Slot 0 by default (shows Empty slot panel)
    selectSlot(0);
}

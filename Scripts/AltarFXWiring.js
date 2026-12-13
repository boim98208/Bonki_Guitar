/**
 * Altar DSP FX Wiring for Bonki Guitar
 * 10-Slot Scrollable Multi-FX Rack
 * Every slot is simultaneously visible in a horizontal scrollable viewport.
 * Each slot has a top module dropdown, compact module controls, and a bottom bypass switch.
 */

namespace AltarFX
{
    const var NUM_SLOTS = 10;

    // ==========================================
    // 1. PROCESSOR HANDLES
    // ==========================================
    const var fxGate = Synth.getEffect("gate");
    const var fxTranspose = Synth.getEffect("transpose");
    const var fxPick = Synth.getEffect("pick");
    const var fxOctave = Synth.getEffect("octave");
    const var fxChug = Synth.getEffect("chug");

    const var fxSlots = [
        Synth.getEffect("modularSlot0"),
        Synth.getEffect("modularSlot1"),
        Synth.getEffect("modularSlot2"),
        Synth.getEffect("modularSlot3"),
        Synth.getEffect("modularSlot4"),
        Synth.getEffect("modularSlot5"),
        Synth.getEffect("modularSlot6"),
        Synth.getEffect("modularSlot7"),
        Synth.getEffect("modularSlot8"),
        Synth.getEffect("modularSlot9")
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
        Synth.getEffect("slotEQ8"),
        Synth.getEffect("slotEQ9")
    ];

    inline function setFXParam(fx, paramName, value)
    {
        if (fx != 0)
            fx.setAttribute(fx.getAttributeIndex(paramName), value);
    }

    inline function setCompVis(comp, vis)
    {
        if (comp != 0)
            comp.set("visible", vis);
    }

    // ==========================================
    // 2. STATE STORAGE PER SLOT (10 SLOTS)
    // ==========================================
    var isUpdatingUI = false;
    var isDelayCompEnabled = true;
    var slotBypassed = [false, false, false, false, false, false, false, false, false, false];
    var pendingBrowseSlot = 0;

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
        "Clipper",
        "Flanger",
        "Phaser",
        "Wah"
    ];

    const var moduleKeys = [
        "",
        "overdrive",
        "amp",
        "cab",
        "reverb",
        "delay",
        "chorus",
        "ringmod",
        "pitchshifter",
        "compressor",
        "multiband",
        "",
        "clipper",
        "flanger",
        "phaser",
        "wah"
    ];

    var copiedFX = {
        hasCopy: false,
        module: 0,
        params: {},
        eqState: ""
    };

    const var overdriveModeNames = ["Screamer", "Fuzz", "Rat", "Wavefolder", "Bitcrusher", "Glitch"];
    const var ampModeNames = ["Clean", "Dirty", "NAM"];
    const var reverbModeNames = ["Room", "Hall / Chamber", "Spring", "Ambient", "Shimmer"];
    const var delayModeNames = ["Digital", "Tape", "Ping-Pong"];
    const var ringmodModeNames = ["Sine", "Square", "Saw", "Envelope"];
    const var pitchShiftModeNames = ["Spectral HQ", "Spectral Fast", "Granular"];
    const var flangerModeNames = ["Classic", "Thru-Zero", "Jet"];
    const var phaserModeNames = ["4-Stage", "8-Stage", "12-Stage Dirt"];
    const var wahModeNames = ["Pedal", "Auto-Env", "LFO"];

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

    inline function createDefaultSlotState()
    {
        return {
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
            },
            flanger: {
                Mode: 0.0,
                Rate: 0.4,
                Depth: 0.6,
                Manual: 2.0,
                Feedback: 0.5,
                Mix: 0.5
            },
            phaser: {
                Mode: 1.0,
                Rate: 0.5,
                Depth: 0.75,
                Center: 750.0,
                Feedback: 0.55,
                Mix: 0.5
            },
            wah: {
                Mode: 0.0,
                Pedal: 0.5,
                Q: 1.0,
                Range: 1.0,
                Rate: 2.0,
                Mix: 1.0
            }
        };
    }

    var slotStates = [];
    for (var i = 0; i < NUM_SLOTS; i++)
        slotStates[i] = createDefaultSlotState();

    // ==========================================
    // 3. SLOT PANELS & SCROLLABLE RACK REFERENCES
    // ==========================================
    const var pnlSlots = [];
    const var cmbSlots = [];
    const var btnBypassSlots = [];
    const var lblSlotEmpties = [];
    const var slotModPanels = [];

    for (var s = 0; s < NUM_SLOTS; s++)
    {
        pnlSlots[s] = Content.getComponent("pnlSlot" + s);
        cmbSlots[s] = Content.getComponent("cmbSlot" + s);
        btnBypassSlots[s] = Content.getComponent("btnBypassSlot" + s);
        lblSlotEmpties[s] = Content.getComponent("lblSlot" + s + "_Empty");

        slotModPanels[s] = [0];
        for (var m = 1; m <= 15; m++)
            slotModPanels[s][m] = Content.getComponent("pnlSlot" + s + "_Mod" + m);
    }

    // Render EmptyPedal_Bypass.png when empty/bypassed, EmptyPedal_Enabled.png when enabled
    inline function onSlotPanelPaint(g)
    {
        local idx = this.data.slotIdx;
        local isOff = isDefined(idx) ? (slotBypassed[idx] || slotStates[idx].module == 0) : true;
        local w = this.getWidth();
        local h = this.getHeight();

        local imgName = isOff ? "pedalBypass" : "pedalEnabled";
        local imgW = isOff ? 251.0 : 253.0;
        local imgH = isOff ? 560.0 : 573.0;

        local drawW = h * (imgW / imgH);
        if (drawW > w) drawW = w;
        local dx = (w - drawW) * 0.5;

        g.drawImage(imgName, [dx, 0.0, drawW, h], 0, 0);
    }

    for (var psIdx = 0; psIdx < NUM_SLOTS; psIdx++)
    {
        if (pnlSlots[psIdx] != 0)
        {
            pnlSlots[psIdx].loadImage("{PROJECT_FOLDER}EmptyPedal_Bypass.png", "pedalBypass");
            pnlSlots[psIdx].loadImage("{PROJECT_FOLDER}EmptyPedal_Enabled.png", "pedalEnabled");
            pnlSlots[psIdx].data.slotIdx = psIdx;
            pnlSlots[psIdx].setPaintRoutine(onSlotPanelPaint);
        }
    }

    // ==========================================
    // 3B. HAND-DRAWN COMBOBOX LOOK AND FEEL
    // ==========================================
    const var fxComboLAF = Content.createLocalLookAndFeel();

    const var sketchBoxPath = Content.createPath();
    sketchBoxPath.startNewSubPath(0.015, 0.08);
    sketchBoxPath.quadraticTo(0.48, 0.02, 0.985, 0.07);
    sketchBoxPath.quadraticTo(0.995, 0.50, 0.98, 0.93);
    sketchBoxPath.quadraticTo(0.52, 0.98, 0.015, 0.94);
    sketchBoxPath.quadraticTo(0.005, 0.50, 0.015, 0.06);

    const var sketchAccentPath = Content.createPath();
    sketchAccentPath.startNewSubPath(0.00, 0.04);
    sketchAccentPath.quadraticTo(0.45, 0.08, 1.00, 0.03);
    sketchAccentPath.startNewSubPath(0.02, 0.96);
    sketchAccentPath.quadraticTo(0.55, 0.92, 0.99, 0.97);

    const var sketchCaretPath = Content.createPath();
    sketchCaretPath.startNewSubPath(0.0, 0.15);
    sketchCaretPath.quadraticTo(0.28, 0.55, 0.50, 0.88);
    sketchCaretPath.quadraticTo(0.74, 0.50, 1.0, 0.12);

    const var sketchTickPath = Content.createPath();
    sketchTickPath.startNewSubPath(0.08, 0.55);
    sketchTickPath.quadraticTo(0.24, 0.78, 0.38, 0.90);
    sketchTickPath.quadraticTo(0.64, 0.45, 0.94, 0.10);

    inline function drawSketchBorder(g, x, y, w, h, mainCol, accentCol, mainThick)
    {
        g.setColour(accentCol);
        g.drawPath(sketchAccentPath, [x, y, w, h], { Thickness: mainThick * 0.6, JointStyle: "curved", EndCapStyle: "rounded" });
        g.setColour(mainCol);
        g.drawPath(sketchBoxPath, [x + 0.5, y + 0.5, w - 1.0, h - 1.0], { Thickness: mainThick, JointStyle: "curved", EndCapStyle: "rounded" });
    }

    inline function onDrawHandComboBox(g, obj)
    {
        local a = obj.area;
        local x = a[0];
        local y = a[1];
        local w = a[2];
        local h = a[3];

        local fillCol = obj.down ? 0xFFE2E2E2 : (obj.hover ? 0xFFF3F3F3 : 0xEBFFFFFF);
        g.setColour(fillCol);
        g.fillRoundedRectangle([x + 1.0, y + 1.0, w - 2.0, h - 2.0], 2.0);

        drawSketchBorder(g, x + 0.5, y + 0.5, w - 1.0, h - 1.0, obj.hover ? 0xFF000000 : 0xFF1A1A1A, 0x551A1A1A, 1.5);

        local isCompact = (w < 75.0);
        local arrowW = isCompact ? 7.0 : 9.0;
        local arrowH = isCompact ? 4.5 : 5.5;
        local arrowX = x + w - (isCompact ? 11.5 : 15.0);
        local arrowY = y + (h - arrowH) * 0.5;
        g.setColour(obj.enabled ? 0xFF181818 : 0xFF777777);
        g.drawPath(sketchCaretPath, [arrowX, arrowY, arrowW, arrowH], { Thickness: 1.5, JointStyle: "curved", EndCapStyle: "rounded" });

        local textX = x + (isCompact ? 4.5 : 7.0);
        local textW = w - (isCompact ? 16.5 : 24.0);
        local fontSize = isCompact ? 11.5 : 14.5;
        g.setFont("Shehroz", fontSize);
        while (fontSize > 8.5 && g.getStringWidth(obj.text) > textW)
        {
            fontSize -= 0.5;
            g.setFont("Shehroz", fontSize);
        }
        g.setColour(obj.enabled ? 0xFF141414 : 0xFF777777);
        g.drawAlignedText(obj.text, [textX, y, textW, h], "left");
    }

    inline function onDrawHandPopupBg(g, obj)
    {
        local w = obj.width;
        local h = obj.height;
        g.setColour(0xFFFDFDFD);
        g.fillRect([0.0, 0.0, w, h]);
        drawSketchBorder(g, 1.0, 1.0, w - 2.0, h - 2.0, 0xFF1A1A1A, 0x441A1A1A, 1.5);
    }

    inline function onDrawHandPopupItem(g, obj)
    {
        local a = obj.area;
        local x = a[0];
        local y = a[1];
        local w = a[2];
        local h = a[3];

        if (obj.isSeparator)
        {
            g.setColour(0x661A1A1A);
            g.drawLine(x + 6.0, x + w - 6.0, y + h * 0.5, y + h * 0.5, 1.0);
            return;
        }

        if (obj.isHighlighted)
        {
            g.setColour(0x1E000000);
            g.fillRoundedRectangle([x + 3.0, y + 1.0, w - 6.0, h - 2.0], 2.0);
            g.setColour(0x881A1A1A);
            g.drawLine(x + 6.0, x + w - 6.0, y + h - 2.0, y + h - 2.0, 1.0);
        }

        if (obj.isTicked)
        {
            g.setColour(0xFF141414);
            g.drawPath(sketchTickPath, [x + 6.0, y + (h - 9.0) * 0.5, 9.0, 9.0], { Thickness: 1.6, JointStyle: "curved", EndCapStyle: "rounded" });
        }

        local fontSize = 14.0;
        local textW = w - 24.0;
        g.setFont("Shehroz", fontSize);
        while (fontSize > 9.5 && g.getStringWidth(obj.text) > textW)
        {
            fontSize -= 0.5;
            g.setFont("Shehroz", fontSize);
        }
        g.setColour(obj.isActive ? 0xFF141414 : 0xFF888888);
        g.drawAlignedText(obj.text, [x + 19.0, y, textW, h], "left");
    }

    fxComboLAF.registerFunction("drawComboBox", onDrawHandComboBox);
    fxComboLAF.registerFunction("drawPopupMenuBackground", onDrawHandPopupBg);
    fxComboLAF.registerFunction("drawPopupMenuItem", onDrawHandPopupItem);

    // ==========================================
    // 4. NAM & CAB IR LOADING PER SLOT
    // ==========================================
    const var grm = Engine.getGlobalRoutingManager();
    const var namCable = grm.getCable("nam");

    inline function loadNAMModelFile(slotIdx, filePath, displayName)
    {
        if (filePath == "")
            return;

        local f = FileSystem.fromAbsolutePath(filePath);
        if (!f.isFile())
            return;

        local modelStr = f.loadAsString();
        namCable.sendData(modelStr);

        slotStates[slotIdx].amp.namPath = filePath;
        slotStates[slotIdx].amp.namName = displayName;

        local lbl = Content.getComponent("s" + slotIdx + "_Amp_NAMName");
        if (lbl != 0)
            lbl.set("text", displayName);
    }

    inline function onFileSelectedNAM(file)
    {
        if (!file.isFile())
            return;

        loadNAMModelFile(pendingBrowseSlot, file.toString(0), file.toString(3));
    }

    inline function loadCabIRFile(slotIdx, isCabB, filePath, displayName)
    {
        if (filePath == "")
            return;

        local asp = Synth.getAudioSampleProcessor("modularSlot" + slotIdx);
        if (asp != 0)
        {
            local irSlot = asp.getAudioFile(isCabB ? 1 : 0);
            if (irSlot != 0)
                irSlot.loadFile(filePath);
        }

        if (isCabB)
        {
            slotStates[slotIdx].cab.cabBPath = filePath;
            slotStates[slotIdx].cab.cabBName = displayName;
            local lblB = Content.getComponent("s" + slotIdx + "_Cab_CabBName");
            if (lblB != 0) lblB.set("text", displayName);
        }
        else
        {
            slotStates[slotIdx].cab.cabAPath = filePath;
            slotStates[slotIdx].cab.cabAName = displayName;
            local lblA = Content.getComponent("s" + slotIdx + "_Cab_CabAName");
            if (lblA != 0) lblA.set("text", displayName);
        }
    }

    inline function onFileSelectedCabA(file)
    {
        if (!file.isFile()) return;
        loadCabIRFile(pendingBrowseSlot, false, file.toString(0), file.toString(3));
    }

    inline function onFileSelectedCabB(file)
    {
        if (!file.isFile()) return;
        loadCabIRFile(pendingBrowseSlot, true, file.toString(0), file.toString(3));
    }

    // ==========================================
    // 5. PARAMETER PUSHING (STATE -> C++ DSP)
    // ==========================================
    inline function pushSlotParamsToDSP(slotIdx, modIdx)
    {
        local fx = fxSlots[slotIdx];
        if (fx == 0) return;

        setFXParam(fx, "Module", modIdx);

        if (modIdx == 1)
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
        else if (modIdx == 2)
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
        else if (modIdx == 3)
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
        else if (modIdx == 4)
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
        else if (modIdx == 5)
        {
            local d = slotStates[slotIdx].delay;
            setFXParam(fx, "DelayMode", d.DelayMode);
            setFXParam(fx, "DelayMix", d.Mix);
            setFXParam(fx, "DelayTime", d.DelayTime);
            setFXParam(fx, "DelayFeedback", d.Feedback);
            setFXParam(fx, "DelayDamping", d.Damping);
            setFXParam(fx, "DelayModulation", d.Modulation);
            setFXParam(fx, "DelayStereoWidth", d.StereoWidth);
        }
        else if (modIdx == 6)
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
        else if (modIdx == 7)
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
        else if (modIdx == 8)
        {
            local ps = slotStates[slotIdx].pitchshifter;
            setFXParam(fx, "PitchShiftPitch", ps.Pitch);
            setFXParam(fx, "PitchShiftMix", ps.Mix);
            setFXParam(fx, "PitchShiftAlgorithm", ps.Algorithm);
        }
        else if (modIdx == 9)
        {
            local comp = slotStates[slotIdx].compressor;
            setFXParam(fx, "CompThreshold", comp.Threshold);
            setFXParam(fx, "CompRatio", comp.Ratio);
            setFXParam(fx, "CompAttack", comp.Attack);
            setFXParam(fx, "CompRelease", comp.Release);
            setFXParam(fx, "CompOutputGain", comp.OutputGain);
            setFXParam(fx, "CompMix", comp.Mix);
        }
        else if (modIdx == 10)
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
        else if (modIdx == 12)
        {
            local clp = slotStates[slotIdx].clipper;
            setFXParam(fx, "ClipperGain", clp.Gain);
            setFXParam(fx, "ClipperCeiling", clp.Ceiling);
            setFXParam(fx, "ClipperOutputGain", clp.OutputGain);
            setFXParam(fx, "ClipperMix", clp.Mix);
        }
        else if (modIdx == 13)
        {
            local fl = slotStates[slotIdx].flanger;
            setFXParam(fx, "FlangerMode", fl.Mode);
            setFXParam(fx, "FlangerRate", fl.Rate);
            setFXParam(fx, "FlangerDepth", fl.Depth);
            setFXParam(fx, "FlangerManual", fl.Manual);
            setFXParam(fx, "FlangerFeedback", fl.Feedback);
            setFXParam(fx, "FlangerMix", fl.Mix);
        }
        else if (modIdx == 14)
        {
            local ph = slotStates[slotIdx].phaser;
            setFXParam(fx, "PhaserMode", ph.Mode);
            setFXParam(fx, "PhaserRate", ph.Rate);
            setFXParam(fx, "PhaserDepth", ph.Depth);
            setFXParam(fx, "PhaserCenter", ph.Center);
            setFXParam(fx, "PhaserFeedback", ph.Feedback);
            setFXParam(fx, "PhaserMix", ph.Mix);
        }
        else if (modIdx == 15)
        {
            local w = slotStates[slotIdx].wah;
            setFXParam(fx, "WahMode", w.Mode);
            setFXParam(fx, "WahPedal", w.Pedal);
            setFXParam(fx, "WahQ", w.Q);
            setFXParam(fx, "WahRange", w.Range);
            setFXParam(fx, "WahRate", w.Rate);
            setFXParam(fx, "WahMix", w.Mix);
        }
    }

    // ==========================================
    // 6. PER-SLOT MODE VISIBILITY & UI SYNC
    // ==========================================
    inline function updateSlotModeVisibilityAndLabels(slotIdx)
    {
        local st = slotStates[slotIdx];

        // Overdrive mode visibility & label
        local odMode = Math.round(st.overdrive.Mode);
        local odLbl = Content.getComponent("s" + slotIdx + "_Overdrive_ModeText");
        if (odLbl != 0)
            odLbl.set("text", "Mode: " + ((odMode >= 0 && odMode < overdriveModeNames.length) ? overdriveModeNames[odMode] : ""));

        local showFold = (odMode == 3);
        local showBits = (odMode == 4 || odMode == 5);
        local showBend = (odMode == 5);
        setCompVis(Content.getComponent("s" + slotIdx + "_Overdrive_FoldAmount"), showFold);
        setCompVis(Content.getComponent("lbl_s" + slotIdx + "_Overdrive_FoldAmount"), showFold);
        setCompVis(Content.getComponent("s" + slotIdx + "_Overdrive_Bits"), showBits);
        setCompVis(Content.getComponent("lbl_s" + slotIdx + "_Overdrive_Bits"), showBits);
        setCompVis(Content.getComponent("s" + slotIdx + "_Overdrive_SRReduction"), showBits);
        setCompVis(Content.getComponent("lbl_s" + slotIdx + "_Overdrive_SRReduction"), showBits);
        setCompVis(Content.getComponent("s" + slotIdx + "_Overdrive_CircuitBend"), showBend);
        setCompVis(Content.getComponent("lbl_s" + slotIdx + "_Overdrive_CircuitBend"), showBend);

        // Amp mode visibility & label
        local aMode = Math.round(st.amp.Mode);
        local ampLbl = Content.getComponent("s" + slotIdx + "_Amp_ModeText");
        if (ampLbl != 0)
            ampLbl.set("text", "Mode: " + ((aMode >= 0 && aMode < ampModeNames.length) ? ampModeNames[aMode] : ""));

        setCompVis(Content.getComponent("s" + slotIdx + "_Amp_CleanToneStackMode"), aMode == 0);
        setCompVis(Content.getComponent("lbl_s" + slotIdx + "_Amp_CleanToneStackMode"), aMode == 0);
        setCompVis(Content.getComponent("s" + slotIdx + "_Amp_DirtyToneStackMode"), aMode == 1);
        setCompVis(Content.getComponent("lbl_s" + slotIdx + "_Amp_DirtyToneStackMode"), aMode == 1);
        setCompVis(Content.getComponent("s" + slotIdx + "_Amp_DistortionMode"), aMode == 1);
        setCompVis(Content.getComponent("lbl_s" + slotIdx + "_Amp_DistortionMode"), aMode == 1);
        setCompVis(Content.getComponent("s" + slotIdx + "_Amp_BrowseNAM"), aMode == 2);
        setCompVis(Content.getComponent("s" + slotIdx + "_Amp_NAMName"), aMode == 2);
        setCompVis(Content.getComponent("s" + slotIdx + "_Amp_Slim"), aMode == 2);
        setCompVis(Content.getComponent("lbl_s" + slotIdx + "_Amp_Slim"), aMode == 2);

        // Reverb, Delay, Ringmod, PitchShift mode labels
        local rMode = Math.round(st.reverb.ReverbMode);
        local revLbl = Content.getComponent("s" + slotIdx + "_Reverb_ModeText");
        if (revLbl != 0)
            revLbl.set("text", "Mode: " + ((rMode >= 0 && rMode < reverbModeNames.length) ? reverbModeNames[rMode] : ""));

        local dMode = Math.round(st.delay.DelayMode);
        local dlyLbl = Content.getComponent("s" + slotIdx + "_Delay_ModeText");
        if (dlyLbl != 0)
            dlyLbl.set("text", "Mode: " + ((dMode >= 0 && dMode < delayModeNames.length) ? delayModeNames[dMode] : ""));

        local rmMode = Math.round(st.ringmod.RingmodMode);
        local rmLbl = Content.getComponent("s" + slotIdx + "_Ringmod_ModeText");
        if (rmLbl != 0)
            rmLbl.set("text", "Mode: " + ((rmMode >= 0 && rmMode < ringmodModeNames.length) ? ringmodModeNames[rmMode] : ""));

        local psMode = Math.round(st.pitchshifter.Algorithm);
        local psLbl = Content.getComponent("s" + slotIdx + "_PitchShift_ModeText");
        if (psLbl != 0)
            psLbl.set("text", "Mode: " + ((psMode >= 0 && psMode < pitchShiftModeNames.length) ? pitchShiftModeNames[psMode] : ""));

        // Flanger, Phaser, Wah mode labels & Wah Rate visibility
        if (isDefined(st.flanger))
        {
            local flMode = Math.round(st.flanger.Mode);
            local flLbl = Content.getComponent("s" + slotIdx + "_Flanger_ModeText");
            if (flLbl != 0)
                flLbl.set("text", "Mode: " + ((flMode >= 0 && flMode < flangerModeNames.length) ? flangerModeNames[flMode] : ""));
        }

        if (isDefined(st.phaser))
        {
            local phMode = Math.round(st.phaser.Mode);
            local phLbl = Content.getComponent("s" + slotIdx + "_Phaser_ModeText");
            if (phLbl != 0)
                phLbl.set("text", "Mode: " + ((phMode >= 0 && phMode < phaserModeNames.length) ? phaserModeNames[phMode] : ""));
        }

        if (isDefined(st.wah))
        {
            local wMode = Math.round(st.wah.Mode);
            local wLbl = Content.getComponent("s" + slotIdx + "_Wah_ModeText");
            if (wLbl != 0)
                wLbl.set("text", "Mode: " + ((wMode >= 0 && wMode < wahModeNames.length) ? wahModeNames[wMode] : ""));
            setCompVis(Content.getComponent("s" + slotIdx + "_Wah_Rate"), wMode > 0);
            setCompVis(Content.getComponent("lbl_s" + slotIdx + "_Wah_Rate"), wMode > 0);
        }

        // Delay Tempo Sync visibility
        local isSync = (isDefined(st.delay.DelayTempoSync) && st.delay.DelayTempoSync > 0.5);
        setCompVis(Content.getComponent("s" + slotIdx + "_Delay_DelayTime"), !isSync);
        setCompVis(Content.getComponent("lbl_s" + slotIdx + "_Delay_DelayTime"), !isSync);
        setCompVis(Content.getComponent("s" + slotIdx + "_Delay_DelayNoteIndex"), isSync);
        setCompVis(Content.getComponent("lbl_s" + slotIdx + "_Delay_DelayNoteIndex"), isSync);
        setCompVis(Content.getComponent("s" + slotIdx + "_Delay_NoteValue"), isSync);
    }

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

        slotStates[slotIdx].delay.DelayTime = sec;
        setFXParam(fxSlots[slotIdx], "DelayTime", sec);

        local lblNote = Content.getComponent("s" + slotIdx + "_Delay_NoteValue");
        if (lblNote != 0)
            lblNote.set("text", delayNoteNames[idx]);
    }

    // ==========================================
    // 7. AUTOMATIC DELAY COMPENSATION (PDC)
    // ==========================================
    const var btnDelayComp = Content.getComponent("btnDelayComp");
    const var lblDelayCompStatus = Content.getComponent("lblDelayCompStatus");
    const var btnTranspose = Content.getComponent("btnTranspose");
    const var knbTranspose = Content.getComponent("knbTranspose");
    const var btnOctave = Content.getComponent("btnOctave");
    const var knbOctave = Content.getComponent("knbOctave");

    inline function updateDelayCompensation()
    {
        local sr = Engine.getSampleRate();
        if (sr <= 0.0) sr = 44100.0;

        local totalLatencySamples = 0;

        if (isDelayCompEnabled)
        {
            // 1. Sample Pre-Transient (~20ms)
            totalLatencySamples += Math.round(sr * 0.020);

            // 2. Master Transpose (enabled via button)
            if (btnTranspose != 0 && btnTranspose.getValue() > 0.5)
                totalLatencySamples += Math.round(sr * 0.02125);

            // 2b. Master Octave (enabled via button)
            if (btnOctave != 0 && btnOctave.getValue() > 0.5)
                totalLatencySamples += Math.round(sr * 0.02125);

            // 3. Modular Slots (check all 10 slots for active Pitch Shifter)
            local s = 0;
            for (s = 0; s < NUM_SLOTS; s++)
            {
                if (!slotBypassed[s] && slotStates[s].module == 8)
                {
                    local ps = slotStates[s].pitchshifter;
                    if (Math.abs(ps.Pitch) >= 0.01 && ps.Mix > 0.001)
                    {
                        if (ps.Algorithm == 0.0)
                            totalLatencySamples += Math.round(sr * 0.025);
                        else if (ps.Algorithm == 1.0)
                            totalLatencySamples += Math.round(sr * 0.011);
                    }
                }
            }
        }

        Engine.setLatencySamples(totalLatencySamples);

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
    // 8. SLOT SELECTION, VISIBILITY, BYPASS & SYNC
    // ==========================================
    inline function showSlotModulePanel(slotIdx, modIdx)
    {
        if (lblSlotEmpties[slotIdx] != 0)
            lblSlotEmpties[slotIdx].set("visible", modIdx == 0);

        local m = 1;
        for (m = 1; m <= 15; m++)
        {
            if (slotModPanels[slotIdx][m] != 0)
                slotModPanels[slotIdx][m].set("visible", m == modIdx);
        }

        if (pnlSlots[slotIdx] != 0)
            pnlSlots[slotIdx].repaint();
    }

    inline function setSlotBypassed(slotIdx, isBypassed)
    {
        slotBypassed[slotIdx] = isBypassed;
        local mod = slotStates[slotIdx].module;

        if (fxSlots[slotIdx] != 0)
            fxSlots[slotIdx].setBypassed(isBypassed);

        if (slotEQs[slotIdx] != 0)
            slotEQs[slotIdx].setBypassed(isBypassed || (mod != 11));

        // Filmstrip uses 1 = Active, 0 = Bypassed (matches PurgeSustainBtn)
        if (btnBypassSlots[slotIdx] != 0)
            btnBypassSlots[slotIdx].setValue(isBypassed ? 0 : 1);

        if (pnlSlots[slotIdx] != 0)
            pnlSlots[slotIdx].repaint();

        updateDelayCompensation();
    }

    const var paramSpecs = [
        // Overdrive (1)
        { prefix: "Overdrive_Mode", modKey: "overdrive", key: "Mode", dsp: "ODMode", isCombo: true, special: "odMode" },
        { prefix: "Overdrive_Drive", modKey: "overdrive", key: "Drive", dsp: "ODDrive", isCombo: false, special: "" },
        { prefix: "Overdrive_Tone", modKey: "overdrive", key: "Tone", dsp: "ODTone", isCombo: false, special: "" },
        { prefix: "Overdrive_FoldAmount", modKey: "overdrive", key: "FoldAmount", dsp: "ODFoldAmount", isCombo: false, special: "" },
        { prefix: "Overdrive_Bits", modKey: "overdrive", key: "Bits", dsp: "ODBits", isCombo: false, special: "" },
        { prefix: "Overdrive_SRReduction", modKey: "overdrive", key: "SRReduction", dsp: "ODSRReduction", isCombo: false, special: "" },
        { prefix: "Overdrive_CircuitBend", modKey: "overdrive", key: "CircuitBend", dsp: "ODCircuitBend", isCombo: false, special: "" },
        { prefix: "Overdrive_Mix", modKey: "overdrive", key: "Mix", dsp: "ODMix", isCombo: false, special: "" },
        { prefix: "Overdrive_OutputGain", modKey: "overdrive", key: "OutputGain", dsp: "ODOutputGain", isCombo: false, special: "" },

        // Amp (2)
        { prefix: "Amp_Mode", modKey: "amp", key: "Mode", dsp: "AmpMode", isCombo: true, special: "ampMode" },
        { prefix: "Amp_InputGain", modKey: "amp", key: "InputGain", dsp: "AmpInputGain", isCombo: false, special: "" },
        { prefix: "Amp_Low", modKey: "amp", key: "Low", dsp: "AmpLow", isCombo: false, special: "" },
        { prefix: "Amp_Mid", modKey: "amp", key: "Mid", dsp: "AmpMid", isCombo: false, special: "" },
        { prefix: "Amp_High", modKey: "amp", key: "High", dsp: "AmpHigh", isCombo: false, special: "" },
        { prefix: "Amp_Presence", modKey: "amp", key: "Presence", dsp: "AmpPresence", isCombo: false, special: "" },
        { prefix: "Amp_OutputGain", modKey: "amp", key: "OutputGain", dsp: "AmpOutputGain", isCombo: false, special: "" },
        { prefix: "Amp_Slim", modKey: "amp", key: "Slim", dsp: "AmpSlim", isCombo: false, special: "" },
        { prefix: "Amp_CleanToneStackMode", modKey: "amp", key: "CleanToneStackMode", dsp: "AmpCleanToneStackMode", isCombo: true, special: "" },
        { prefix: "Amp_DirtyToneStackMode", modKey: "amp", key: "DirtyToneStackMode", dsp: "AmpDirtyToneStackMode", isCombo: true, special: "" },
        { prefix: "Amp_DistortionMode", modKey: "amp", key: "DistortionMode", dsp: "AmpDistortionMode", isCombo: true, special: "" },

        // Cab (3)
        { prefix: "Cab_Mix", modKey: "cab", key: "Mix", dsp: "CabMix", isCombo: false, special: "" },
        { prefix: "Cab_CabAGain", modKey: "cab", key: "CabAGain", dsp: "CabAGain", isCombo: false, special: "" },
        { prefix: "Cab_CabAPan", modKey: "cab", key: "CabAPan", dsp: "CabAPan", isCombo: false, special: "" },
        { prefix: "Cab_CabAAxis", modKey: "cab", key: "CabAAxis", dsp: "CabAAxis", isCombo: false, special: "" },
        { prefix: "Cab_CabADistance", modKey: "cab", key: "CabADistance", dsp: "CabADistance", isCombo: false, special: "" },
        { prefix: "Cab_CabADelay", modKey: "cab", key: "CabADelay", dsp: "CabADelay", isCombo: false, special: "" },
        { prefix: "Cab_CabBGain", modKey: "cab", key: "CabBGain", dsp: "CabBGain", isCombo: false, special: "" },
        { prefix: "Cab_CabBPan", modKey: "cab", key: "CabBPan", dsp: "CabBPan", isCombo: false, special: "" },
        { prefix: "Cab_CabBAxis", modKey: "cab", key: "CabBAxis", dsp: "CabBAxis", isCombo: false, special: "" },
        { prefix: "Cab_CabBDistance", modKey: "cab", key: "CabBDistance", dsp: "CabBDistance", isCombo: false, special: "" },
        { prefix: "Cab_CabBDelay", modKey: "cab", key: "CabBDelay", dsp: "CabBDelay", isCombo: false, special: "" },

        // Reverb (4)
        { prefix: "Reverb_ReverbMode", modKey: "reverb", key: "ReverbMode", dsp: "ReverbMode", isCombo: true, special: "reverbMode" },
        { prefix: "Reverb_Mix", modKey: "reverb", key: "Mix", dsp: "ReverbMix", isCombo: false, special: "" },
        { prefix: "Reverb_PreDelay", modKey: "reverb", key: "PreDelay", dsp: "ReverbPreDelay", isCombo: false, special: "" },
        { prefix: "Reverb_RoomSize", modKey: "reverb", key: "RoomSize", dsp: "ReverbRoomSize", isCombo: false, special: "" },
        { prefix: "Reverb_Decay", modKey: "reverb", key: "Decay", dsp: "ReverbDecay", isCombo: false, special: "" },
        { prefix: "Reverb_DampingFrequency", modKey: "reverb", key: "DampingFrequency", dsp: "ReverbDampingFrequency", isCombo: false, special: "" },
        { prefix: "Reverb_ChorusDepth", modKey: "reverb", key: "ChorusDepth", dsp: "ReverbChorusDepth", isCombo: false, special: "" },

        // Delay (5)
        { prefix: "Delay_DelayMode", modKey: "delay", key: "DelayMode", dsp: "DelayMode", isCombo: true, special: "delayMode" },
        { prefix: "Delay_Mix", modKey: "delay", key: "Mix", dsp: "DelayMix", isCombo: false, special: "" },
        { prefix: "Delay_DelayTime", modKey: "delay", key: "DelayTime", dsp: "DelayTime", isCombo: false, special: "" },
        { prefix: "Delay_Feedback", modKey: "delay", key: "Feedback", dsp: "DelayFeedback", isCombo: false, special: "" },
        { prefix: "Delay_Damping", modKey: "delay", key: "Damping", dsp: "DelayDamping", isCombo: false, special: "" },
        { prefix: "Delay_Modulation", modKey: "delay", key: "Modulation", dsp: "DelayModulation", isCombo: false, special: "" },
        { prefix: "Delay_StereoWidth", modKey: "delay", key: "StereoWidth", dsp: "DelayStereoWidth", isCombo: false, special: "" },

        // Chorus (6)
        { prefix: "Chorus_ChorusMix", modKey: "chorus", key: "ChorusMix", dsp: "ChorusMix", isCombo: false, special: "" },
        { prefix: "Chorus_ChorusVoices", modKey: "chorus", key: "ChorusVoices", dsp: "ChorusVoices", isCombo: false, special: "" },
        { prefix: "Chorus_ChorusRate", modKey: "chorus", key: "ChorusRate", dsp: "ChorusRate", isCombo: false, special: "" },
        { prefix: "Chorus_ChorusDepth", modKey: "chorus", key: "ChorusDepth", dsp: "ChorusDepth", isCombo: false, special: "" },
        { prefix: "Chorus_ChorusFeedback", modKey: "chorus", key: "ChorusFeedback", dsp: "ChorusFeedback", isCombo: false, special: "" },
        { prefix: "Chorus_ChorusDelayTime", modKey: "chorus", key: "ChorusDelayTime", dsp: "ChorusDelayTime", isCombo: false, special: "" },
        { prefix: "Chorus_ChorusTone", modKey: "chorus", key: "ChorusTone", dsp: "ChorusTone", isCombo: false, special: "" },

        // Ringmod (7)
        { prefix: "Ringmod_RingmodMode", modKey: "ringmod", key: "RingmodMode", dsp: "RingmodMode", isCombo: true, special: "ringmodMode" },
        { prefix: "Ringmod_RingmodMix", modKey: "ringmod", key: "RingmodMix", dsp: "RingmodMix", isCombo: false, special: "" },
        { prefix: "Ringmod_RingmodFrequency", modKey: "ringmod", key: "RingmodFrequency", dsp: "RingmodFrequency", isCombo: false, special: "" },
        { prefix: "Ringmod_RingmodDepth", modKey: "ringmod", key: "RingmodDepth", dsp: "RingmodDepth", isCombo: false, special: "" },
        { prefix: "Ringmod_RingmodLFORate", modKey: "ringmod", key: "RingmodLFORate", dsp: "RingmodLFORate", isCombo: false, special: "" },
        { prefix: "Ringmod_RingmodLFODepth", modKey: "ringmod", key: "RingmodLFODepth", dsp: "RingmodLFODepth", isCombo: false, special: "" },
        { prefix: "Ringmod_RingmodFilterFrequency", modKey: "ringmod", key: "RingmodFilterFrequency", dsp: "RingmodFilterFrequency", isCombo: false, special: "" },

        // Pitch Shift (8)
        { prefix: "PitchShift_Pitch", modKey: "pitchshifter", key: "Pitch", dsp: "PitchShiftPitch", isCombo: false, special: "pitchShift" },
        { prefix: "PitchShift_Mix", modKey: "pitchshifter", key: "Mix", dsp: "PitchShiftMix", isCombo: false, special: "pitchShift" },
        { prefix: "PitchShift_Algorithm", modKey: "pitchshifter", key: "Algorithm", dsp: "PitchShiftAlgorithm", isCombo: true, special: "pitchShift" },

        // Compressor (9)
        { prefix: "Comp_Threshold", modKey: "compressor", key: "Threshold", dsp: "CompThreshold", isCombo: false, special: "" },
        { prefix: "Comp_Ratio", modKey: "compressor", key: "Ratio", dsp: "CompRatio", isCombo: false, special: "" },
        { prefix: "Comp_Attack", modKey: "compressor", key: "Attack", dsp: "CompAttack", isCombo: false, special: "" },
        { prefix: "Comp_Release", modKey: "compressor", key: "Release", dsp: "CompRelease", isCombo: false, special: "" },
        { prefix: "Comp_OutputGain", modKey: "compressor", key: "OutputGain", dsp: "CompOutputGain", isCombo: false, special: "" },
        { prefix: "Comp_Mix", modKey: "compressor", key: "Mix", dsp: "CompMix", isCombo: false, special: "" },

        // Multiband (10)
        { prefix: "MBC_LowXOver", modKey: "multiband", key: "LowXOver", dsp: "MBCLowXOver", isCombo: false, special: "" },
        { prefix: "MBC_HighXOver", modKey: "multiband", key: "HighXOver", dsp: "MBCHighXOver", isCombo: false, special: "" },
        { prefix: "MBC_Attack", modKey: "multiband", key: "Attack", dsp: "MBCAttack", isCombo: false, special: "" },
        { prefix: "MBC_Release", modKey: "multiband", key: "Release", dsp: "MBCRelease", isCombo: false, special: "" },
        { prefix: "MBC_Mix", modKey: "multiband", key: "Mix", dsp: "MBCMix", isCombo: false, special: "" },
        { prefix: "MBC_LowThreshold", modKey: "multiband", key: "LowThreshold", dsp: "MBCLowThreshold", isCombo: false, special: "" },
        { prefix: "MBC_LowRatio", modKey: "multiband", key: "LowRatio", dsp: "MBCLowRatio", isCombo: false, special: "" },
        { prefix: "MBC_LowGain", modKey: "multiband", key: "LowGain", dsp: "MBCLowGain", isCombo: false, special: "" },
        { prefix: "MBC_MidThreshold", modKey: "multiband", key: "MidThreshold", dsp: "MBCMidThreshold", isCombo: false, special: "" },
        { prefix: "MBC_MidRatio", modKey: "multiband", key: "MidRatio", dsp: "MBCMidRatio", isCombo: false, special: "" },
        { prefix: "MBC_MidGain", modKey: "multiband", key: "MidGain", dsp: "MBCMidGain", isCombo: false, special: "" },
        { prefix: "MBC_HighThreshold", modKey: "multiband", key: "HighThreshold", dsp: "MBCHighThreshold", isCombo: false, special: "" },
        { prefix: "MBC_HighRatio", modKey: "multiband", key: "HighRatio", dsp: "MBCHighRatio", isCombo: false, special: "" },
        { prefix: "MBC_HighGain", modKey: "multiband", key: "HighGain", dsp: "MBCHighGain", isCombo: false, special: "" },

        // Clipper (12)
        { prefix: "Clipper_Gain", modKey: "clipper", key: "Gain", dsp: "ClipperGain", isCombo: false, special: "" },
        { prefix: "Clipper_Ceiling", modKey: "clipper", key: "Ceiling", dsp: "ClipperCeiling", isCombo: false, special: "" },
        { prefix: "Clipper_OutputGain", modKey: "clipper", key: "OutputGain", dsp: "ClipperOutputGain", isCombo: false, special: "" },
        { prefix: "Clipper_Mix", modKey: "clipper", key: "Mix", dsp: "ClipperMix", isCombo: false, special: "" },

        // Flanger (13)
        { prefix: "Flanger_Mode", modKey: "flanger", key: "Mode", dsp: "FlangerMode", isCombo: true, special: "flangerMode" },
        { prefix: "Flanger_Rate", modKey: "flanger", key: "Rate", dsp: "FlangerRate", isCombo: false, special: "" },
        { prefix: "Flanger_Depth", modKey: "flanger", key: "Depth", dsp: "FlangerDepth", isCombo: false, special: "" },
        { prefix: "Flanger_Manual", modKey: "flanger", key: "Manual", dsp: "FlangerManual", isCombo: false, special: "" },
        { prefix: "Flanger_Feedback", modKey: "flanger", key: "Feedback", dsp: "FlangerFeedback", isCombo: false, special: "" },
        { prefix: "Flanger_Mix", modKey: "flanger", key: "Mix", dsp: "FlangerMix", isCombo: false, special: "" },

        // Phaser (14)
        { prefix: "Phaser_Mode", modKey: "phaser", key: "Mode", dsp: "PhaserMode", isCombo: true, special: "phaserMode" },
        { prefix: "Phaser_Rate", modKey: "phaser", key: "Rate", dsp: "PhaserRate", isCombo: false, special: "" },
        { prefix: "Phaser_Depth", modKey: "phaser", key: "Depth", dsp: "PhaserDepth", isCombo: false, special: "" },
        { prefix: "Phaser_Center", modKey: "phaser", key: "Center", dsp: "PhaserCenter", isCombo: false, special: "" },
        { prefix: "Phaser_Feedback", modKey: "phaser", key: "Feedback", dsp: "PhaserFeedback", isCombo: false, special: "" },
        { prefix: "Phaser_Mix", modKey: "phaser", key: "Mix", dsp: "PhaserMix", isCombo: false, special: "" },

        // Wah (15)
        { prefix: "Wah_Mode", modKey: "wah", key: "Mode", dsp: "WahMode", isCombo: true, special: "wahMode" },
        { prefix: "Wah_Pedal", modKey: "wah", key: "Pedal", dsp: "WahPedal", isCombo: false, special: "" },
        { prefix: "Wah_Q", modKey: "wah", key: "Q", dsp: "WahQ", isCombo: false, special: "" },
        { prefix: "Wah_Range", modKey: "wah", key: "Range", dsp: "WahRange", isCombo: false, special: "" },
        { prefix: "Wah_Rate", modKey: "wah", key: "Rate", dsp: "WahRate", isCombo: false, special: "" },
        { prefix: "Wah_Mix", modKey: "wah", key: "Mix", dsp: "WahMix", isCombo: false, special: "" }
    ];

    inline function syncSlotUI(slotIdx)
    {
        isUpdatingUI = true;
        local st = slotStates[slotIdx];
        local mod = st.module;

        if (cmbSlots[slotIdx] != 0)
            cmbSlots[slotIdx].setValue(mod + 1);

        showSlotModulePanel(slotIdx, mod);

        local pi = 0;
        for (pi = 0; pi < paramSpecs.length; pi++)
        {
            local p = paramSpecs[pi];
            local comp = Content.getComponent("s" + slotIdx + "_" + p.prefix);
            if (comp != 0)
            {
                local rawVal = st[p.modKey][p.key];
                comp.setValue(p.isCombo ? (rawVal + 1.0) : rawVal);
            }
        }

        // Amp NAM name
        local lblNam = Content.getComponent("s" + slotIdx + "_Amp_NAMName");
        if (lblNam != 0)
            lblNam.set("text", st.amp.namName);

        // Cab names
        local lblCabA = Content.getComponent("s" + slotIdx + "_Cab_CabAName");
        if (lblCabA != 0) lblCabA.set("text", st.cab.cabAName);
        local lblCabB = Content.getComponent("s" + slotIdx + "_Cab_CabBName");
        if (lblCabB != 0) lblCabB.set("text", st.cab.cabBName);

        // Delay tempo controls
        local isSync = (isDefined(st.delay.DelayTempoSync) && st.delay.DelayTempoSync > 0.5);
        local bpmVal = isDefined(st.delay.DelayBPM) ? st.delay.DelayBPM : 120.0;
        local noteIdx = isDefined(st.delay.DelayNoteIndex) ? Math.round(st.delay.DelayNoteIndex) : 10;

        local btnSync = Content.getComponent("s" + slotIdx + "_Delay_DelayTempoSync");
        if (btnSync != 0)
        {
            btnSync.setValue(isSync ? 1 : 0);
            btnSync.set("text", isSync ? "Sync: On" : "Sync");
        }
        local lblBpm = Content.getComponent("s" + slotIdx + "_Delay_DelayBPM");
        if (lblBpm != 0) lblBpm.set("text", "" + Math.round(bpmVal));
        local knbNote = Content.getComponent("s" + slotIdx + "_Delay_DelayNoteIndex");
        if (knbNote != 0) knbNote.setValue(noteIdx);
        local lblNoteVal = Content.getComponent("s" + slotIdx + "_Delay_NoteValue");
        if (lblNoteVal != 0)
            lblNoteVal.set("text", (noteIdx >= 0 && noteIdx < delayNoteNames.length) ? delayNoteNames[noteIdx] : "");

        updateSlotModeVisibilityAndLabels(slotIdx);
        isUpdatingUI = false;
    }

    // ==========================================
    // 9. DATA-DRIVEN CONTROL WIRING (ALL 10 SLOTS)
    // ==========================================
    const var controlMeta = {};

    inline function loadSlotExternalFiles(slotIdx)
    {
        local mod = slotStates[slotIdx].module;
        if (mod == 2 && slotStates[slotIdx].amp.Mode == 2.0 && slotStates[slotIdx].amp.namPath != "")
            loadNAMModelFile(slotIdx, slotStates[slotIdx].amp.namPath, slotStates[slotIdx].amp.namName);

        if (mod == 3)
        {
            if (slotStates[slotIdx].cab.cabAPath != "")
                loadCabIRFile(slotIdx, false, slotStates[slotIdx].cab.cabAPath, slotStates[slotIdx].cab.cabAName);
            if (slotStates[slotIdx].cab.cabBPath != "")
                loadCabIRFile(slotIdx, true, slotStates[slotIdx].cab.cabBPath, slotStates[slotIdx].cab.cabBName);
        }
    }

    inline function copySlotFX(slotIdx)
    {
        local mod = slotStates[slotIdx].module;

        // Keep any previously copied FX if Copy FX is triggered on an Empty slot
        if (mod != 0)
        {
            copiedFX.hasCopy = true;
            copiedFX.module = mod;

            local modKey = (mod >= 0 && mod < moduleKeys.length) ? moduleKeys[mod] : "";
            copiedFX.params = (modKey != "") ? slotStates[slotIdx][modKey].clone() : {};
            copiedFX.eqState = (mod == 11 && slotEQs[slotIdx] != 0) ? slotEQs[slotIdx].exportState() : "";
        }

        isUpdatingUI = true;
        if (cmbSlots[slotIdx] != 0)
            cmbSlots[slotIdx].setValue(mod + 1);
        isUpdatingUI = false;
    }

    inline function pasteSlotFX(slotIdx)
    {
        local newMod = copiedFX.hasCopy ? copiedFX.module : 0;
        slotStates[slotIdx].module = newMod;

        if (newMod > 0 && newMod < moduleKeys.length)
        {
            local modKey = moduleKeys[newMod];
            if (modKey != "")
                slotStates[slotIdx][modKey] = copiedFX.params.clone();
        }

        pushSlotParamsToDSP(slotIdx, newMod);

        if (newMod == 5 && slotStates[slotIdx].delay.DelayTempoSync > 0.5)
            applySyncedDelayTime(slotIdx);

        if (slotEQs[slotIdx] != 0)
        {
            if (newMod == 11 && copiedFX.eqState != "")
                slotEQs[slotIdx].restoreState(copiedFX.eqState);
            slotEQs[slotIdx].setBypassed(slotBypassed[slotIdx] || (newMod != 11));
        }

        loadSlotExternalFiles(slotIdx);
        syncSlotUI(slotIdx);
        updateDelayCompensation();
    }

    inline function moveSlot(slotIdx, dir)
    {
        if (slotStates[slotIdx].module == 0)
        {
            isUpdatingUI = true;
            if (cmbSlots[slotIdx] != 0) cmbSlots[slotIdx].setValue(1);
            isUpdatingUI = false;
            return;
        }

        // Find nearest empty slot in the requested direction (-1 = left, +1 = right)
        local emptyIdx = -1;
        local k = slotIdx + dir;
        while (k >= 0 && k < NUM_SLOTS)
        {
            if (slotStates[k].module == 0)
            {
                emptyIdx = k;
                break;
            }
            k += dir;
        }

        // No space available in that direction — do not move
        if (emptyIdx == -1)
        {
            isUpdatingUI = true;
            if (cmbSlots[slotIdx] != 0) cmbSlots[slotIdx].setValue(slotStates[slotIdx].module + 1);
            isUpdatingUI = false;
            return;
        }

        // Snapshot CurveEQ states before shifting
        var eqStates = [];
        local ei = 0;
        for (ei = 0; ei < NUM_SLOTS; ei++)
            eqStates[ei] = (slotEQs[ei] != 0) ? slotEQs[ei].exportState() : "";

        if (dir < 0) // Move Left: shift [emptyIdx+1 .. slotIdx] left by 1
        {
            local j = emptyIdx;
            for (j = emptyIdx; j < slotIdx; j++)
            {
                slotStates[j] = slotStates[j + 1];
                slotBypassed[j] = slotBypassed[j + 1];
                eqStates[j] = eqStates[j + 1];
            }
        }
        else // Move Right: shift [slotIdx .. emptyIdx-1] right by 1
        {
            local j = emptyIdx;
            for (j = emptyIdx; j > slotIdx; j--)
            {
                slotStates[j] = slotStates[j - 1];
                slotBypassed[j] = slotBypassed[j - 1];
                eqStates[j] = eqStates[j - 1];
            }
        }

        slotStates[slotIdx] = createDefaultSlotState();
        slotBypassed[slotIdx] = false;

        local startIdx = (dir < 0) ? emptyIdx : slotIdx;
        local endIdx = (dir < 0) ? slotIdx : emptyIdx;
        local s = startIdx;
        for (s = startIdx; s <= endIdx; s++)
        {
            local mod = slotStates[s].module;
            pushSlotParamsToDSP(s, mod);

            if (slotEQs[s] != 0)
            {
                if (s != slotIdx && eqStates[s] != "")
                    slotEQs[s].restoreState(eqStates[s]);
                slotEQs[s].setBypassed(slotBypassed[s] || (mod != 11));
            }

            loadSlotExternalFiles(s);

            setSlotBypassed(s, slotBypassed[s]);
            syncSlotUI(s);
        }

        updateDelayCompensation();
    }

    inline function onSlotModuleCombo(component, value)
    {
        if (isUpdatingUI) return;
        local meta = controlMeta[component.get("id")];
        if (!isDefined(meta)) return;

        local s = meta.slot;
        local sel = Math.round(value);
        if (sel == 17) // Move Left
        {
            moveSlot(s, -1);
            return;
        }
        if (sel == 18) // Move Right
        {
            moveSlot(s, 1);
            return;
        }
        if (sel == 19) // Copy FX
        {
            copySlotFX(s);
            return;
        }
        if (sel == 20) // Paste FX
        {
            pasteSlotFX(s);
            return;
        }

        local newMod = sel - 1;
        if (newMod < 0) newMod = 0;

        slotStates[s].module = newMod;
        pushSlotParamsToDSP(s, newMod);

        if (slotEQs[s] != 0)
            slotEQs[s].setBypassed(slotBypassed[s] || (newMod != 11));

        if (newMod == 2 && slotStates[s].amp.Mode == 2.0 && slotStates[s].amp.namPath != "")
            loadNAMModelFile(s, slotStates[s].amp.namPath, slotStates[s].amp.namName);

        showSlotModulePanel(s, newMod);
        updateSlotModeVisibilityAndLabels(s);
        updateDelayCompensation();
    }

    inline function onSlotBypassBtn(component, value)
    {
        local meta = controlMeta[component.get("id")];
        if (!isDefined(meta)) return;
        setSlotBypassed(meta.slot, value < 0.5);
    }

    inline function onSlotParamControl(component, value)
    {
        if (isUpdatingUI) return;
        local meta = controlMeta[component.get("id")];
        if (!isDefined(meta)) return;

        local s = meta.slot;
        local val = meta.isCombo ? (value - 1.0) : value;

        slotStates[s][meta.modKey][meta.key] = val;
        setFXParam(fxSlots[s], meta.dsp, val);

        if (meta.special == "ampMode")
        {
            if (val == 2.0)
            {
                if (slotStates[s].amp.namPath != "")
                    loadNAMModelFile(s, slotStates[s].amp.namPath, slotStates[s].amp.namName);
                else
                {
                    local defaultModel = FileSystem.getFolder(FileSystem.Samples).getChildFile("NAM_Profiles/SinMix Soldano SLO100.nam");
                    if (defaultModel.isFile())
                        loadNAMModelFile(s, defaultModel.toString(0), "SinMix Soldano SLO100.nam");
                }
            }
            updateSlotModeVisibilityAndLabels(s);
        }
        else if (meta.special == "odMode" || meta.special == "reverbMode" || meta.special == "delayMode" || meta.special == "ringmodMode" || meta.special == "flangerMode" || meta.special == "phaserMode" || meta.special == "wahMode")
        {
            updateSlotModeVisibilityAndLabels(s);
        }
        else if (meta.special == "pitchShift")
        {
            updateSlotModeVisibilityAndLabels(s);
            updateDelayCompensation();
        }
    }

    inline function onSlotSpecialControl(component, value)
    {
        if (isUpdatingUI) return;
        local meta = controlMeta[component.get("id")];
        if (!isDefined(meta)) return;

        local s = meta.slot;

        if (meta.special == "browseNAM")
        {
            if (value)
            {
                component.setValue(0);
                pendingBrowseSlot = s;
                FileSystem.browse(FileSystem.getFolder(FileSystem.Samples), false, "*.nam;*.json", onFileSelectedNAM);
            }
        }
        else if (meta.special == "browseCabA")
        {
            if (value)
            {
                component.setValue(0);
                pendingBrowseSlot = s;
                FileSystem.browse(FileSystem.getFolder(FileSystem.AudioFiles), false, "*.wav;*.aif;*.aiff", onFileSelectedCabA);
            }
        }
        else if (meta.special == "browseCabB")
        {
            if (value)
            {
                component.setValue(0);
                pendingBrowseSlot = s;
                FileSystem.browse(FileSystem.getFolder(FileSystem.AudioFiles), false, "*.wav;*.aif;*.aiff", onFileSelectedCabB);
            }
        }
        else if (meta.special == "delaySync")
        {
            local isSync = (value > 0.5);
            slotStates[s].delay.DelayTempoSync = isSync ? 1 : 0;
            component.set("text", isSync ? "Sync: On" : "Sync");
            updateSlotModeVisibilityAndLabels(s);
            if (isSync)
                applySyncedDelayTime(s);
            else
                setFXParam(fxSlots[s], "DelayTime", slotStates[s].delay.DelayTime);
        }
        else if (meta.special == "delayNote")
        {
            local idx = Math.round(value);
            slotStates[s].delay.DelayNoteIndex = idx;
            if (slotStates[s].delay.DelayTempoSync > 0.5)
                applySyncedDelayTime(s);
            else
            {
                local lblN = Content.getComponent("s" + s + "_Delay_NoteValue");
                if (lblN != 0)
                    lblN.set("text", (idx >= 0 && idx < delayNoteNames.length) ? delayNoteNames[idx] : "");
            }
        }
        else if (meta.special == "delayBpm")
        {
            local parsed = parseFloat(component.get("text"));
            if (!isDefined(parsed) || parsed < 20.0 || parsed > 400.0)
                parsed = 120.0;
            component.set("text", "" + Math.round(parsed));
            slotStates[s].delay.DelayBPM = parsed;
            if (slotStates[s].delay.DelayTempoSync > 0.5)
                applySyncedDelayTime(s);
        }
    }

    // Wire all 10 slots
    for (var sIdx = 0; sIdx < NUM_SLOTS; sIdx++)
    {
        if (cmbSlots[sIdx] != 0)
        {
            controlMeta[cmbSlots[sIdx].get("id")] = { slot: sIdx };
            cmbSlots[sIdx].setControlCallback(onSlotModuleCombo);
            cmbSlots[sIdx].setLocalLookAndFeel(fxComboLAF);
        }

        if (btnBypassSlots[sIdx] != 0)
        {
            controlMeta[btnBypassSlots[sIdx].get("id")] = { slot: sIdx };
            btnBypassSlots[sIdx].setControlCallback(onSlotBypassBtn);
        }

        for (pSpec in paramSpecs)
        {
            var cid = "s" + sIdx + "_" + pSpec.prefix;
            var comp = Content.getComponent(cid);
            if (comp != 0)
            {
                controlMeta[cid] = {
                    slot: sIdx,
                    modKey: pSpec.modKey,
                    key: pSpec.key,
                    dsp: pSpec.dsp,
                    isCombo: pSpec.isCombo,
                    special: pSpec.special
                };
                comp.setControlCallback(onSlotParamControl);
                if (pSpec.isCombo)
                    comp.setLocalLookAndFeel(fxComboLAF);
            }
        }

        // Special non-DSP / browse / tempo controls per slot
        var specials = [
            { suffix: "Amp_BrowseNAM", special: "browseNAM" },
            { suffix: "Cab_BrowseCabA", special: "browseCabA" },
            { suffix: "Cab_BrowseCabB", special: "browseCabB" },
            { suffix: "Delay_DelayTempoSync", special: "delaySync" },
            { suffix: "Delay_DelayNoteIndex", special: "delayNote" },
            { suffix: "Delay_DelayBPM", special: "delayBpm" }
        ];
        for (sp in specials)
        {
            var spId = "s" + sIdx + "_" + sp.suffix;
            var spComp = Content.getComponent(spId);
            if (spComp != 0)
            {
                controlMeta[spId] = { slot: sIdx, special: sp.special };
                spComp.setControlCallback(onSlotSpecialControl);
            }
        }
    }

    // ==========================================
    // 10. PRE-FX CONTROLS (MASTER INPUT / UTILITY)
    // ==========================================
    const var knbGateThreshold = Content.getComponent("knbGateThreshold");
    const var knbGateAttack = Content.getComponent("knbGateAttack");
    const var knbGateRelease = Content.getComponent("knbGateRelease");
    const var knbChugStrength = Content.getComponent("knbChugStrength");
    const var knbPickStrength = Content.getComponent("knbPickStrength");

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

    inline function onTranspose(c, v)
    {
        local ratio = Math.pow(2.0, v / 12.0);
        setFXParam(fxTranspose, "FreqRatio", ratio);
    }

    inline function onOctave(c, v)
    {
        setFXParam(fxOctave, "Octave", v);
    }

    inline function onChugStrength(c, v) { setFXParam(fxChug, "Strength", v); }
    inline function onPickStrength(c, v) { setFXParam(fxPick, "Strength", v); }

    if (knbGateThreshold != 0) knbGateThreshold.setControlCallback(onGateThreshold);
    if (knbGateAttack != 0) knbGateAttack.setControlCallback(onGateAttack);
    if (knbGateRelease != 0) knbGateRelease.setControlCallback(onGateRelease);
    if (btnTranspose != 0) btnTranspose.setControlCallback(onBtnTranspose);
    if (btnOctave != 0) btnOctave.setControlCallback(onBtnOctave);
    if (knbTranspose != 0) knbTranspose.setControlCallback(onTranspose);
    if (knbOctave != 0) knbOctave.setControlCallback(onOctave);
    if (knbChugStrength != 0) knbChugStrength.setControlCallback(onChugStrength);
    if (knbPickStrength != 0) knbPickStrength.setControlCallback(onPickStrength);

    // ==========================================
    // 11. MONO / STEREO OPTIMIZATION
    // ==========================================
    inline function setMonoProcessing(isMono)
    {
        local v = isMono ? 1.0 : 0.0;
        local s = 0;
        for (s = 0; s < NUM_SLOTS; s++)
        {
            slotStates[s].overdrive.Mono = v;
            slotStates[s].amp.Mono = v;

            if (slotStates[s].module == 1)
                setFXParam(fxSlots[s], "ODMono", v);
            else if (slotStates[s].module == 2)
                setFXParam(fxSlots[s], "AmpMono", v);
        }
    }

    // ==========================================
    // 12. FX RACK PRESET SAVING & LOADING (.json)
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

        local eqIdx = 0;
        var eqStates = [];
        for (eqIdx = 0; eqIdx < NUM_SLOTS; eqIdx++)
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

        if (isDefined(preset.slotStates))
        {
            local loadedLen = preset.slotStates.length;
            local s = 0;
            for (s = 0; s < NUM_SLOTS; s++)
            {
                if (s < loadedLen && isDefined(preset.slotStates[s]))
                    slotStates[s] = preset.slotStates[s];
                else
                    slotStates[s] = createDefaultSlotState();

                local mod = slotStates[s].module;
                pushSlotParamsToDSP(s, mod);

                if (slotEQs[s] != 0)
                {
                    slotEQs[s].setBypassed(slotBypassed[s] || (mod != 11));
                    if (isDefined(preset.slotEQStates) && isDefined(preset.slotEQStates[s]))
                        slotEQs[s].restoreState(preset.slotEQStates[s]);
                }

                loadSlotExternalFiles(s);

                syncSlotUI(s);
            }

            local bpIdx = 0;
            for (bpIdx = 0; bpIdx < NUM_SLOTS; bpIdx++)
            {
                local isBp = (isDefined(preset.slotBypassed) && bpIdx < preset.slotBypassed.length) ? preset.slotBypassed[bpIdx] : false;
                setSlotBypassed(bpIdx, isBp);
            }
        }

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
            Console.print("AltarFX: Saved FX preset to " + targetFile.toString(0));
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
        Console.print("AltarFX: Successfully loaded FX preset " + file.toString(3));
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
    // 13. INITIALIZE ALL 10 SLOTS
    // ==========================================
    for (var initS = 0; initS < NUM_SLOTS; initS++)
    {
        setFXParam(fxSlots[initS], "Module", 0.0);
        setSlotBypassed(initS, false);
        syncSlotUI(initS);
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

    if (fxTranspose != 0) fxTranspose.setBypassed(true);
    if (fxOctave != 0) fxOctave.setBypassed(true);

    updateDelayCompensation();
}

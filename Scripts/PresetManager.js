/**
 * Full Instrument Preset Manager (Method 1: HISE Custom User Preset Model)
 *
 * Saves and restores:
 *  - Every UI knob, slider, button, and combo box with saveInPreset=1
 *  - Full AltarFX modular state (all 9 slots, CurveEQs, NAM/Cab files, bypasses, PDC)
 *  - Integrates with HISE UserPresets (*.preset), Preset Browser, and DAW state recall
 *
 * Note: ShowButtons (ShowPlayingModeButton, ShowArticulationsButton, ShowDebugPanelButton,
 * ShowFXRackButton) and UI navigation buttons have saveInPreset="0" so loading a preset
 * never switches your active view tab.
 */

namespace PresetManager
{
    const var uph = Engine.createUserPresetHandler();

    const var btnSaveFullPreset = Content.getComponent("btnSaveFullPreset");
    const var btnLoadFullPreset = Content.getComponent("btnLoadFullPreset");
    const var lblFullPresetName = Content.getComponent("lblFullPresetName");

    inline function onUserPresetSave(presetName)
    {
        var presetObj = {};

        // Automatically captures every knob, slider, button, and combo box with saveInPreset=1 (returns an Array)
        presetObj.controls = uph.createObjectForSaveInPresetComponents();

        // Capture AltarFX 9-slot modular rack, CurveEQs, NAM/Cab paths, and PDC state
        presetObj.fxState = AltarFX.exportFXState();

        // To save any extra custom script variables later, add them here:
        // presetObj.myCustomVar = Globals.myCustomVar;

        return presetObj;
    }

    inline function onUserPresetLoad(presetData)
    {
        if (!isDefined(presetData))
            return;

        // 1. Restore all UI knobs, sliders, buttons, and combo boxes (runs their callbacks)
        if (isDefined(presetData.controls))
            uph.updateSaveInPresetComponents(presetData.controls);

        // 2. Restore AltarFX 9-slot modular state, CurveEQs, NAM/Cab IRs, and PDC
        if (isDefined(presetData.fxState))
            AltarFX.importFXState(presetData.fxState);

        // 3. To restore any extra custom script variables later, read them here:
        // if (isDefined(presetData.myCustomVar)) Globals.myCustomVar = presetData.myCustomVar;
    }

    inline function onUserPresetPostLoad(presetFile)
    {
        if (isDefined(presetFile) && lblFullPresetName != 0)
            lblFullPresetName.set("text", presetFile.toString(3));
    }

    inline function onUserPresetPostSave(presetFile)
    {
        if (isDefined(presetFile) && lblFullPresetName != 0)
            lblFullPresetName.set("text", presetFile.toString(3));
    }

    // Enable Method 1: Hybrid Custom User Preset Model
    uph.setUseCustomUserPresetModel(onUserPresetLoad, onUserPresetSave, false);
    uph.setPostCallback(onUserPresetPostLoad);
    uph.setPostSaveCallback(onUserPresetPostSave);

    // GUI Save / Load Preset buttons (separate from FX Rack Save FX / Load FX)
    inline function onFileSaveFullPreset(targetFile)
    {
        if (!isDefined(targetFile))
            return;

        Engine.saveUserPreset(targetFile);
        if (lblFullPresetName != 0)
            lblFullPresetName.set("text", targetFile.toString(3));
    }

    inline function onFileLoadFullPreset(file)
    {
        if (!isDefined(file) || !file.isFile())
            return;

        Engine.loadUserPreset(file);
    }

    inline function onBtnSaveFullPreset(c, v)
    {
        if (v)
        {
            c.setValue(0);
            FileSystem.browse(FileSystem.getFolder(FileSystem.UserPresets), true, "*.preset", onFileSaveFullPreset);
        }
    }

    inline function onBtnLoadFullPreset(c, v)
    {
        if (v)
        {
            c.setValue(0);
            FileSystem.browse(FileSystem.getFolder(FileSystem.UserPresets), false, "*.preset", onFileLoadFullPreset);
        }
    }

    if (btnSaveFullPreset != 0)
    {
        btnSaveFullPreset.set("isMomentary", true);
        btnSaveFullPreset.set("saveInPreset", false);
        btnSaveFullPreset.setValue(0);
        btnSaveFullPreset.setControlCallback(onBtnSaveFullPreset);
    }

    if (btnLoadFullPreset != 0)
    {
        btnLoadFullPreset.set("isMomentary", true);
        btnLoadFullPreset.set("saveInPreset", false);
        btnLoadFullPreset.setValue(0);
        btnLoadFullPreset.setControlCallback(onBtnLoadFullPreset);
    }
}

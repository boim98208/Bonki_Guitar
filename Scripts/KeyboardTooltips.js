/**
 * Keyboard Tooltips for Bonki Guitar
 *
 * Detects mouse hover per MIDI key on PlayingModeKeyboard via a LocalLookAndFeel
 * while preserving the default HISE vector key appearance and key colors.
 * Any key without an explicit assignment falls back to "Key <number>".
 */

namespace KeyboardTooltips
{
    const var NUM_MIDI_KEYS = 128;
    const var PlayingModeKeyboard = Content.getComponent("PlayingModeKeyboard");

    const var customTooltips = [];
    customTooltips.reserve(NUM_MIDI_KEYS);
    for (var i = 0; i < NUM_MIDI_KEYS; i++)
        customTooltips.push("");

    var hoveredNote = -1;

    // Reusable normalized bottom-bevel trapezoid for vector black key shading
    const var blackKeyBevelPath = Content.createPath();
    blackKeyBevelPath.startNewSubPath(0.0, 1.0);
    blackKeyBevelPath.lineTo(0.22, 0.0);
    blackKeyBevelPath.lineTo(0.78, 0.0);
    blackKeyBevelPath.lineTo(1.0, 1.0);
    blackKeyBevelPath.closeSubPath();

    /** Assign a tooltip string to a single MIDI key (0..127). */
    inline function setKeyTooltip(noteNumber, text)
    {
        if (noteNumber >= 0 && noteNumber < NUM_MIDI_KEYS)
            customTooltips[noteNumber] = text;
    }

    /** Assign the same tooltip string to an inclusive MIDI key range [startNote..endNote]. */
    inline function setKeyTooltipRange(startNote, endNote, text)
    {
        local lo = (startNote < 0) ? 0 : startNote;
        local hi = (endNote >= NUM_MIDI_KEYS) ? (NUM_MIDI_KEYS - 1) : endNote;
        local n = lo;
        for (n = lo; n <= hi; n++)
            customTooltips[n] = text;
    }

    /** Remove a custom assignment so the key reverts to the "Key <number>" placeholder. */
    inline function clearKeyTooltip(noteNumber)
    {
        if (noteNumber >= 0 && noteNumber < NUM_MIDI_KEYS)
            customTooltips[noteNumber] = "";
    }

    /** Return the tooltip for a specific MIDI key, or "" if out of range. */
    inline function getKeyTooltip(noteNumber)
    {
        if (noteNumber < 0 || noteNumber >= NUM_MIDI_KEYS)
            return "";

        if (customTooltips[noteNumber] != "")
            return customTooltips[noteNumber];

        return "Key " + noteNumber;
    }

    inline function getHoveredNote()
    {
        if (PlayingModeKeyboard == 0 || !PlayingModeKeyboard.get("visible"))
            hoveredNote = -1;

        return hoveredNote;
    }

    /** Returns the hovered key tooltip, or "" when no keyboard key is hovered. */
    inline function getHoveredTooltip()
    {
        local n = getHoveredNote();
        if (n < 0)
            return "";

        return getKeyTooltip(n);
    }

    inline function updateHoverState(noteNumber, isHover)
    {
        if (isHover)
            hoveredNote = noteNumber;
        else if (hoveredNote == noteNumber)
            hoveredNote = -1;
    }

    // =========================================================================
    // CUSTOM KEY TOOLTIP ASSIGNMENTS (MIDI Notes 0..127)
    // Add your own explicit key or range assignments below.
    // Unassigned keys display the placeholder "Key <noteNumber>".
    //
    // Examples:
    //   setKeyTooltip(24, "Sustain");
    //   setKeyTooltip(25, "Palm Mute");
    //   setKeyTooltipRange(40, 88, "Playable Guitar Range");
    // =========================================================================



    // =========================================================================
    // LOOK AND FEEL (hover tracking + HISE vector key rendering)
    // =========================================================================
    const var keyboardLAF = Content.createLocalLookAndFeel();

    inline function onDrawWhiteNote(g, obj)
    {
        updateHoverState(obj.noteNumber, obj.hover);

        local a = obj.area;
        local x = a[0];
        local y = a[1];
        local w = a[2];
        local h = a[3];
        local cornerSize = w * 0.1;

        if (!obj.down)
            h = h - Math.floor(h / 20.0);

        local botCol = obj.down ? 0xFFAAAAAA : 0xFFCCCCCC;
        g.setGradientFill([0xFFEEEEEE, 0.0, 0.0, botCol, 0.0, y + h]);
        g.fillRoundedRectangle([x + 1.0, y - cornerSize, w - 2.0, h + cornerSize], cornerSize);

        if (obj.hover)
        {
            g.setColour(0x1FFF0000);
            g.fillRoundedRectangle([x + 1.0, y - cornerSize, w - 2.0, h + cornerSize], cornerSize);
        }

        g.setGradientFill([0x33000000, 0.0, 0.0, 0x00000000, 0.0, 8.0]);
        g.fillRect([x, y, w, 8.0]);

        g.setColour(0xFF424242);
        g.drawLine(x, x + w, y, y, 2.0);

        if (obj.keyColour != 0)
        {
            g.setColour(obj.keyColour);
            g.fillRoundedRectangle([x + 1.0, y - cornerSize, w - 2.0, h + cornerSize], cornerSize);
        }
    }

    inline function onDrawBlackNote(g, obj)
    {
        updateHoverState(obj.noteNumber, obj.hover);

        local a = obj.area;
        local x = a[0];
        local y = a[1];
        local w = a[2];
        local h = a[3];
        local cornerSize = w * 0.1;
        local ky = y - cornerSize;
        local kh = (h - cornerSize) * 0.9;
        local xOffset = 0.22 * w;
        local shadowHeight = obj.down ? 0.05 : (0.18 * h);

        g.setColour(0xFF333333);
        g.fillRoundedRectangle([x, ky, w, kh], cornerSize);

        g.setGradientFill([0xFF333333, 0.0, 0.0, obj.down ? 0xFF333333 : 0xFF505050, 0.0, h]);
        g.fillRect([x + xOffset, ky + shadowHeight, w - 2.0 * xOffset, kh - 2.0 * shadowHeight]);

        if (obj.hover)
        {
            g.setColour(0x1FFF0000);
            g.fillRoundedRectangle([x, ky, w, kh], cornerSize);
        }

        if (shadowHeight > 0.1)
        {
            local bevelTop = ky + kh - shadowHeight;
            g.setGradientFill([0x36FFFFFF, 0.0, bevelTop, 0x00FFFFFF, 0.0, ky + kh]);
            g.fillPath(blackKeyBevelPath, [x, bevelTop, w, shadowHeight]);
        }

        if (obj.keyColour != 0)
        {
            g.setColour(obj.keyColour);
            g.fillRoundedRectangle([x, ky, w, kh], cornerSize);
        }
    }

    keyboardLAF.registerFunction("drawWhiteNote", onDrawWhiteNote);
    keyboardLAF.registerFunction("drawBlackNote", onDrawBlackNote);

    if (PlayingModeKeyboard != 0)
        PlayingModeKeyboard.setLocalLookAndFeel(keyboardLAF);
}

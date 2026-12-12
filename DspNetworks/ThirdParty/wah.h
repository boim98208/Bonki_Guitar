/*
    CryBaby GCB-95 Wah Pedal for Bonki Guitar
    Based on Julius O. Smith III (Stanford CCRMA / Faust vaeffects.lib crybaby)
    and Guitarix CryBaby resonant pole-zero filter equations:
      - fr(p) = 450 * 2^(2.3 * p) Hz
      - Q(p)  = 2^(2 * (1 - p) + 1) * qScale
      - g(p)  = 0.1 * 4^((1 - p)^2)
      - R     = 1 - pi * (fr / fs) / Q
      - a1    = -2 * R * cos(2 * pi * fr / fs), a2 = R^2
    Modes:
      - Mode 0: Manual Pedal (sweeps directly via Pedal knob 0..1)
      - Mode 1: Auto-Wah Envelope Follower (dynamic pick-driven CryBaby sweep)
      - Mode 2: LFO Wah (continuous rhythmic CryBaby sweep)
*/

#pragma once
#include <JuceHeader.h>
#include <cmath>
#include <algorithm>

namespace project
{
using namespace juce;
using namespace hise;
using namespace scriptnode;

template <int NV> struct wah: public data::base
{
    SNEX_NODE(wah);

    struct MetadataClass
    {
        SN_NODE_ID("wah");
    };

    static constexpr bool isModNode() { return false; };
    static constexpr bool isPolyphonic() { return NV > 1; };
    static constexpr bool hasTail() { return true; };
    static constexpr bool isSuspendedOnSilence() { return false; };
    static constexpr int getFixChannelAmount() { return 2; };
    static constexpr int NumTables = 0;
    static constexpr int NumSliderPacks = 0;
    static constexpr int NumAudioFiles = 0;
    static constexpr int NumFilters = 0;
    static constexpr int NumDisplayBuffers = 0;

    int handleModulation(double& value) { return 0; }
    template <typename T> void processFrame(T& data) {}
    void handleHiseEvent(HiseEvent& e) {}
    void setExternalData(const ExternalData& data, int index) {}

    void prepare(PrepareSpecs specs)
    {
        sampleRate = static_cast<float>(specs.sampleRate > 0.0 ? specs.sampleRate : 44100.0);
        numChannels = juce::jlimit(1, 2, static_cast<int>(specs.numChannels));

        reset();

        pedalSmoothed.reset(sampleRate, 0.015);
        qSmoothed.reset(sampleRate, 0.02);
        rangeSmoothed.reset(sampleRate, 0.02);
        rateSmoothed.reset(sampleRate, 0.02);
        mixSmoothed.reset(sampleRate, 0.02);

        pedalSmoothed.setCurrentAndTargetValue(pedal);
        qSmoothed.setCurrentAndTargetValue(qScale);
        rangeSmoothed.setCurrentAndTargetValue(range);
        rateSmoothed.setCurrentAndTargetValue(rate);
        mixSmoothed.setCurrentAndTargetValue(mix);
    }

    void reset()
    {
        for (int ch = 0; ch < 2; ++ch)
        {
            x1[ch] = x2[ch] = 0.0f;
            y1[ch] = y2[ch] = 0.0f;
        }
        envState = 0.0f;
        lfoPhase = 0.0f;
    }

    template <typename T> void process(T& data)
    {
        auto ptrs = data.getRawDataPointers();
        const int numSamples = data.getNumSamples();
        const int chCount = juce::jlimit(1, 2, data.getNumChannels());

        const float twoPi = MathConstants<float>::twoPi;
        const float envAttackCoeff = std::exp(-1.0f / (0.004f * sampleRate)); // 4ms crisp attack

        for (int s = 0; s < numSamples; ++s)
        {
            const float curPedal = pedalSmoothed.getNextValue();
            const float curQScale = qSmoothed.getNextValue();
            const float curRange = rangeSmoothed.getNextValue();
            const float curRate = rateSmoothed.getNextValue();
            const float curMix = mixSmoothed.getNextValue();

            // Determine effective CryBaby pedal position p in [0, 1]
            float p = curPedal;
            if (mode == 1) // Auto-Wah Envelope
            {
                float absIn = std::abs(ptrs[0][s]);
                if (chCount > 1) absIn = 0.5f * (absIn + std::abs(ptrs[1][s]));

                float decaySec = juce::jlimit(0.03f, 0.8f, 0.6f / juce::jmax(0.5f, curRate));
                float envReleaseCoeff = std::exp(-1.0f / (decaySec * sampleRate));

                if (absIn > envState)
                    envState = envAttackCoeff * envState + (1.0f - envAttackCoeff) * absIn;
                else
                    envState = envReleaseCoeff * envState + (1.0f - envReleaseCoeff) * absIn;

                p = juce::jlimit(0.0f, 1.0f, curPedal * 0.4f + envState * curRange * 3.8f);
            }
            else if (mode == 2) // LFO Wah
            {
                float lfo = 0.5f - 0.5f * std::cos(lfoPhase * twoPi); // 0..1
                p = juce::jlimit(0.0f, 1.0f, curPedal * 0.35f + lfo * curRange * 0.85f);
                lfoPhase += curRate / sampleRate;
                if (lfoPhase >= 1.0f) lfoPhase -= 1.0f;
            }

            // Measured Julius O. Smith III CryBaby GCB-95 curve
            float sweepSpan = (mode == 0) ? (2.3f * curRange) : 2.3f;
            float fr = juce::jlimit(120.0f, sampleRate * 0.4f, 450.0f * std::pow(2.0f, sweepSpan * p));
            float frn = fr / sampleRate;
            float q = juce::jlimit(0.8f, 16.0f, std::pow(2.0f, 2.0f * (1.0f - p) + 1.0f) * curQScale);
            float g = 0.1f * std::pow(4.0f, (1.0f - p) * (1.0f - p));

            float R = juce::jlimit(0.5f, 0.998f, 1.0f - MathConstants<float>::pi * frn / q);
            float theta = twoPi * frn;
            float a1 = -2.0f * R * std::cos(theta);
            float a2 = R * R;

            // Bandpass / CryBaby resonant transfer (zeros at DC & z = +1/-1 shaping)
            float b0 = g * (1.0f - R);
            float b2 = -b0;

            for (int ch = 0; ch < chCount; ++ch)
            {
                float in = ptrs[ch][s];
                // Subtle transistor stage warmth
                float driven = std::tanh(in * 1.15f) / 1.15f;

                float y = b0 * driven + b2 * x2[ch] - a1 * y1[ch] - a2 * y2[ch];
                if (!std::isfinite(y)) y = 0.0f;

                x2[ch] = x1[ch];
                x1[ch] = driven;
                y2[ch] = y1[ch];
                y1[ch] = y;

                // Level compensation for CryBaby punch
                float wet = y * 4.5f;
                ptrs[ch][s] = in * (1.0f - curMix) + wet * curMix;
            }
        }
    }

    template <int P> void setParameter(double v)
    {
        switch (P)
        {
        case 0: mode = static_cast<int>(std::round(v)); break;
        case 1: pedal = static_cast<float>(v); pedalSmoothed.setTargetValue(pedal); break;
        case 2: qScale = static_cast<float>(v); qSmoothed.setTargetValue(qScale); break;
        case 3: range = static_cast<float>(v); rangeSmoothed.setTargetValue(range); break;
        case 4: rate = static_cast<float>(v); rateSmoothed.setTargetValue(rate); break;
        case 5: mix = static_cast<float>(v); mixSmoothed.setTargetValue(mix); break;
        }
    }

    void createParameters(ParameterDataList& data)
    {
        { parameter::data p("WahMode", { 0.0, 2.0 }); registerCallback<0>(p); p.setDefaultValue(0.0); data.add(std::move(p)); }
        { parameter::data p("WahPedal", { 0.0, 1.0 }); registerCallback<1>(p); p.setDefaultValue(0.5); data.add(std::move(p)); }
        { parameter::data p("WahQ", { 0.5, 2.0 }); registerCallback<2>(p); p.setDefaultValue(1.0); data.add(std::move(p)); }
        { parameter::data p("WahRange", { 0.2, 1.5 }); registerCallback<3>(p); p.setDefaultValue(1.0); data.add(std::move(p)); }
        { parameter::data p("WahRate", { 0.1, 10.0 }); registerCallback<4>(p); p.setDefaultValue(2.0); data.add(std::move(p)); }
        { parameter::data p("WahMix", { 0.0, 1.0 }); registerCallback<5>(p); p.setDefaultValue(1.0); data.add(std::move(p)); }
    }

private:
    float sampleRate = 44100.0f;
    int numChannels = 2;

    int mode = 0; // 0 = Manual Pedal, 1 = Auto-Env, 2 = LFO
    float pedal = 0.5f;
    float qScale = 1.0f;
    float range = 1.0f;
    float rate = 2.0f;
    float mix = 1.0f;

    SmoothedValue<float> pedalSmoothed, qSmoothed, rangeSmoothed, rateSmoothed, mixSmoothed;

    float x1[2] = { 0.0f, 0.0f };
    float x2[2] = { 0.0f, 0.0f };
    float y1[2] = { 0.0f, 0.0f };
    float y2[2] = { 0.0f, 0.0f };
    float envState = 0.0f;
    float lfoPhase = 0.0f;
};
}

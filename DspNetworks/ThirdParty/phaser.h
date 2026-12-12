/*
    Multi-Stage Nonlinear Phaser for Bonki Guitar
    Inspired by ChowPhaser (Schulte Compact Phasing 'A' topology) & ChowDSP BYOD Phaser4/Phaser8:
    - Cascaded first-order allpass stages (4, 8, or 12 stages)
    - Bilinear-matched frequency warping coefficient for exact notch tracking
    - Mode 0: 4-Stage Classic (MXR Phase 90 style 2-notch sweep)
    - Mode 1: 8-Stage Studio (Schulte / deep 4-notch stereo sweep)
    - Mode 2: 12-Stage Dirt (12 allpass stages + nonlinear tanh feedback saturation)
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

template <int NV> struct phaser: public data::base
{
    SNEX_NODE(phaser);

    struct MetadataClass
    {
        SN_NODE_ID("phaser");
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

    static constexpr int MAX_STAGES = 12;

    void prepare(PrepareSpecs specs)
    {
        sampleRate = static_cast<float>(specs.sampleRate > 0.0 ? specs.sampleRate : 44100.0);
        numChannels = juce::jlimit(1, 2, static_cast<int>(specs.numChannels));

        reset();

        rateSmoothed.reset(sampleRate, 0.02);
        depthSmoothed.reset(sampleRate, 0.02);
        centerSmoothed.reset(sampleRate, 0.02);
        feedbackSmoothed.reset(sampleRate, 0.02);
        mixSmoothed.reset(sampleRate, 0.02);

        rateSmoothed.setCurrentAndTargetValue(rate);
        depthSmoothed.setCurrentAndTargetValue(depth);
        centerSmoothed.setCurrentAndTargetValue(centerHz);
        feedbackSmoothed.setCurrentAndTargetValue(feedback);
        mixSmoothed.setCurrentAndTargetValue(mix);
    }

    void reset()
    {
        for (int ch = 0; ch < 2; ++ch)
        {
            for (int st = 0; st < MAX_STAGES; ++st)
                apState[ch][st] = 0.0f;
            fbState[ch] = 0.0f;
        }
        lfoPhase = 0.0f;
    }

    template <typename T> void process(T& data)
    {
        auto ptrs = data.getRawDataPointers();
        const int numSamples = data.getNumSamples();
        const int chCount = juce::jlimit(1, 2, data.getNumChannels());

        const int activeStages = (mode == 0) ? 4 : ((mode == 1) ? 8 : 12);
        const float twoPi = MathConstants<float>::twoPi;
        const float piOverSr = MathConstants<float>::pi / sampleRate;

        for (int s = 0; s < numSamples; ++s)
        {
            const float curRate = rateSmoothed.getNextValue();
            const float curDepth = depthSmoothed.getNextValue();
            const float curCenter = centerSmoothed.getNextValue();
            const float curFeedback = feedbackSmoothed.getNextValue();
            const float curMix = mixSmoothed.getNextValue();

            const float phaseInc = curRate / sampleRate;

            for (int ch = 0; ch < chCount; ++ch)
            {
                const float in = ptrs[ch][s];

                // Stereo quadrature LFO (60 degree offset on R)
                float ph = lfoPhase + (ch == 1 ? 0.1667f : 0.0f);
                if (ph >= 1.0f) ph -= 1.0f;

                // Smooth cosine sweep converted to bipolar octave modulation
                float lfo = std::sin(ph * twoPi); // -1..1
                float octaves = curDepth * 2.2f * lfo;
                float fc = juce::jlimit(40.0f, sampleRate * 0.42f, curCenter * std::pow(2.0f, octaves));

                float tanW = std::tan(juce::jlimit(0.001f, 1.4f, fc * piOverSr));
                float a1 = (1.0f - tanW) / (1.0f + tanW);

                float fbSignal = fbState[ch] * curFeedback;
                if (mode == 2) // ChowPhaser-inspired nonlinear dirt in feedback loop
                    fbSignal = std::tanh(fbSignal * 1.4f) * 0.85f;

                float x = in + fbSignal;

                for (int st = 0; st < activeStages; ++st)
                {
                    float y = a1 * x + apState[ch][st];
                    apState[ch][st] = x - a1 * y;
                    x = y;
                }

                // Prevent denormals / blowup
                if (!std::isfinite(x)) x = 0.0f;
                fbState[ch] = juce::jlimit(-2.0f, 2.0f, x);

                // Combine dry + phase-shifted output
                float wet = 0.5f * (in + x);
                ptrs[ch][s] = in * (1.0f - curMix) + wet * curMix;
            }

            lfoPhase += phaseInc;
            if (lfoPhase >= 1.0f) lfoPhase -= 1.0f;
        }
    }

    template <int P> void setParameter(double v)
    {
        switch (P)
        {
        case 0: mode = static_cast<int>(std::round(v)); break;
        case 1: rate = static_cast<float>(v); rateSmoothed.setTargetValue(rate); break;
        case 2: depth = static_cast<float>(v); depthSmoothed.setTargetValue(depth); break;
        case 3: centerHz = static_cast<float>(v); centerSmoothed.setTargetValue(centerHz); break;
        case 4: feedback = static_cast<float>(v); feedbackSmoothed.setTargetValue(feedback); break;
        case 5: mix = static_cast<float>(v); mixSmoothed.setTargetValue(mix); break;
        }
    }

    void createParameters(ParameterDataList& data)
    {
        { parameter::data p("PhaserMode", { 0.0, 2.0 }); registerCallback<0>(p); p.setDefaultValue(1.0); data.add(std::move(p)); }
        { parameter::data p("PhaserRate", { 0.05, 10.0 }); registerCallback<1>(p); p.setDefaultValue(0.5); data.add(std::move(p)); }
        { parameter::data p("PhaserDepth", { 0.0, 1.0 }); registerCallback<2>(p); p.setDefaultValue(0.75); data.add(std::move(p)); }
        { parameter::data p("PhaserCenter", { 100.0, 4000.0 }); registerCallback<3>(p); p.setDefaultValue(750.0); data.add(std::move(p)); }
        { parameter::data p("PhaserFeedback", { -0.95, 0.95 }); registerCallback<4>(p); p.setDefaultValue(0.55); data.add(std::move(p)); }
        { parameter::data p("PhaserMix", { 0.0, 1.0 }); registerCallback<5>(p); p.setDefaultValue(0.5); data.add(std::move(p)); }
    }

private:
    float sampleRate = 44100.0f;
    int numChannels = 2;

    int mode = 1; // 0 = 4-Stage, 1 = 8-Stage, 2 = 12-Stage Dirt
    float rate = 0.5f;
    float depth = 0.75f;
    float centerHz = 750.0f;
    float feedback = 0.55f;
    float mix = 0.5f;

    SmoothedValue<float> rateSmoothed, depthSmoothed, centerSmoothed, feedbackSmoothed, mixSmoothed;

    float apState[2][MAX_STAGES] = {};
    float fbState[2] = { 0.0f, 0.0f };
    float lfoPhase = 0.0f;
};
}

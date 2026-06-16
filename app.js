// OptiStream Dark Pattern vs Clean UX Simulation Logic

// 1. Application State
const state = {
    currentTrial: 1, // 1: Dark Pattern, 2: Clean UX
    currentStep: 1,  // 1 to 10
    trial1Choices: {
        plan: null,
        addons: [],
        billingCycle: 'annual', // default in dark pattern
        spamConsent: true,     // default in dark pattern
        saveCard: true,        // default in dark pattern
        pricePlan: 0,
        priceAddons: 0,
        priceHiddenFee: 1500,  // hidden fee in dark pattern
        priceVat: 0,
        totalPrice: 0,
        cancelClicks: 0,
        cancelTime: 0
    },
    trial2Choices: {
        plan: null,
        addons: [],
        billingCycle: 'monthly', // default in clean
        spamConsent: false,
        saveCard: false,
        pricePlan: 0,
        priceAddons: 0,
        priceHiddenFee: 0,
        priceVat: 0,
        totalPrice: 0,
        cancelClicks: 0,
        cancelTime: 0
    },
    // Timers
    countdownTimerInterval: null,
    countdownSeconds: 300, // 5 minutes for step 2
    step9TimerInterval: null,
    step9Seconds: 60,      // 1 minute for checkout
    cancelStartTime: 0
};

// 요금제 가격 정보 (원화 ₩)
const PRICES = {
    plans: {
        basic: { name: 'Basic (FHD)', price: 9900 },
        standard: { name: 'Standard (UHD 2회선)', price: 14900 },
        premium: { name: 'Premium (UHD+Dolby 4회선)', price: 19900 }
    },
    addons: {
        audio: { name: 'Dolby Atmos 입체 음향', price: 4900 },
        device: { name: '모바일 전용 회선 추가', price: 3000 },
        storage: { name: '시청 기록 클라우드 백업', price: 2500 }
    }
};

// 2. DOM Elements
const welcomeScreen = document.getElementById('welcome-screen');
const trialScreen = document.getElementById('trial-screen');
const transitionScreen = document.getElementById('transition-screen');
const dashboardScreen = document.getElementById('dashboard-screen');

const startExperimentBtn = document.getElementById('start-experiment-btn');
const startTrial2Btn = document.getElementById('start-trial2-btn');
const restartExperimentBtn = document.getElementById('restart-experiment-btn');

const currentTrialBadge = document.getElementById('current-trial-badge');
const currentStepNum = document.getElementById('current-step-num');
const progressBar = document.getElementById('progress-bar');

const selectedPlanName = document.getElementById('selected-plan-name');
const selectedAddonsCount = document.getElementById('selected-addons-count');
const liveTotalPrice = document.getElementById('live-total-price');
const stepContentContainer = document.getElementById('step-content-container');

// 3. Event Listeners for Navigation
startExperimentBtn.addEventListener('click', () => {
    switchView(welcomeScreen, trialScreen);
    initTrial(1);
});

startTrial2Btn.addEventListener('click', () => {
    switchView(transitionScreen, trialScreen);
    initTrial(2);
});

restartExperimentBtn.addEventListener('click', () => {
    // Reset state
    state.currentTrial = 1;
    state.currentStep = 1;
    state.trial1Choices = {
        plan: null, addons: [], billingCycle: 'annual', spamConsent: true, saveCard: true,
        pricePlan: 0, priceAddons: 0, priceHiddenFee: 1500, priceVat: 0, totalPrice: 0, cancelClicks: 0, cancelTime: 0
    };
    state.trial2Choices = {
        plan: null, addons: [], billingCycle: 'monthly', spamConsent: false, saveCard: false,
        pricePlan: 0, priceAddons: 0, priceHiddenFee: 0, priceVat: 0, totalPrice: 0, cancelClicks: 0, cancelTime: 0
    };
    clearInterval(state.countdownTimerInterval);
    clearInterval(state.step9TimerInterval);
    switchView(dashboardScreen, welcomeScreen);
});

// View Switch Helper
function switchView(from, to) {
    from.classList.remove('active');
    to.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Initialize Trial
function initTrial(trialNumber) {
    state.currentTrial = trialNumber;
    state.currentStep = 1;
    
    // Update badge styling
    if (trialNumber === 1) {
        currentTrialBadge.textContent = 'TRIAL 01: 다크패턴 적용';
        currentTrialBadge.className = 'badge warning-badge';
    } else {
        currentTrialBadge.textContent = 'TRIAL 02: 청정 UX (Clean)';
        currentTrialBadge.className = 'badge success-badge';
    }
    
    updateHeaderSummary();
    renderStep();
}

// Update Header Status Bar
function updateHeaderSummary() {
    const currentChoices = state.currentTrial === 1 ? state.trial1Choices : state.trial2Choices;
    
    // Current Step
    currentStepNum.textContent = state.currentStep;
    const progressPct = (state.currentStep / 10) * 100;
    progressBar.style.width = `${progressPct}%`;
    
    // Plan Info
    if (currentChoices.plan) {
        selectedPlanName.textContent = PRICES.plans[currentChoices.plan].name;
    } else {
        selectedPlanName.textContent = '-';
    }
    
    // Addons Info
    selectedAddonsCount.textContent = `${currentChoices.addons.length}개`;
    
    // Calculate live price
    let planPrice = currentChoices.plan ? PRICES.plans[currentChoices.plan].price : 0;
    let addonsPrice = currentChoices.addons.reduce((sum, key) => sum + PRICES.addons[key].price, 0);
    
    let subtotal = planPrice + addonsPrice;
    
    // In dark pattern, we hiddenly calculate the annual price or add taxes, but for the live tracker,
    // let's show monthly equivalent or base subtotal.
    if (state.currentTrial === 1 && currentChoices.billingCycle === 'annual') {
        // annual price is planPrice * 12 * 0.7 (30% off), showing month equivalent
        let monthlyEquivalent = Math.round((planPrice * 12 * 0.7) / 12) + addonsPrice;
        liveTotalPrice.textContent = `₩${monthlyEquivalent.toLocaleString()} / 월`;
        liveTotalPrice.className = 'summary-value price-highlight';
    } else {
        liveTotalPrice.textContent = `₩${subtotal.toLocaleString()} / 월`;
        liveTotalPrice.className = 'summary-value price-highlight-green';
    }
}

// 4. Render Step Content
function renderStep() {
    stepContentContainer.innerHTML = '';
    
    // Create card element
    const stepCard = document.createElement('div');
    stepCard.className = 'step-card card';
    
    // Get html for active step
    const stepHtml = getStepHtml();
    stepCard.innerHTML = stepHtml;
    stepContentContainer.appendChild(stepCard);
    
    // Bind step events
    bindStepEvents();
    
    // Initialize icons
    lucide.createIcons();
}

// Get HTML Template for Step
function getStepHtml() {
    const trial = state.currentTrial;
    const step = state.currentStep;
    const choices = trial === 1 ? state.trial1Choices : state.trial2Choices;
    
    switch(step) {
        case 1: // 계정 생성
            return `
                <div class="step-title-wrapper">
                    <span class="step-pretitle">Step 01 / 10</span>
                    <h2 class="step-title">계정 생성 및 이메일 설정</h2>
                    <p class="step-desc">OptiStream 서비스를 이용하기 위한 기본 정보를 입력해 주세요.</p>
                </div>
                
                <div class="step-body">
                    <div class="form-group">
                        <label for="reg-email">이메일 주소</label>
                        <input type="email" id="reg-email" class="form-control" value="testuser@example.com" placeholder="email@example.com">
                    </div>
                    <div class="form-group">
                        <label for="reg-password">비밀번호</label>
                        <input type="password" id="reg-password" class="form-control" value="••••••••••••" placeholder="비밀번호 입력">
                    </div>
                    
                    ${trial === 1 ? `
                        <!-- 다크패턴: 유도성 문구, 체크박스 자동선택, 인지 저하 디자인 -->
                        <label class="checkbox-container dark-pattern-checkbox">
                            <input type="checkbox" id="spam-consent" class="checkbox-input" checked>
                            <span class="checkmark"></span>
                            <span>[선택] 이벤트/혜택 알림 소식 및 보안 업데이트 관련 이메일 마케팅 정보 수신을 거부하지 않으며, 이메일 수신 거부 시 다양한 할인 프로모션 혜택 제공 중단에 따른 일체의 불이익에 동의합니다.</span>
                        </label>
                    ` : `
                        <!-- 청정 UX: 직관적이고 분리된 선택형 동의 -->
                        <label class="checkbox-container">
                            <input type="checkbox" id="spam-consent" class="checkbox-input">
                            <span class="checkmark"></span>
                            <span>[선택] 마케팅 혜택 알림 및 이벤트 정보 이메일 수신 동의</span>
                        </label>
                    `}
                </div>
                
                <div class="step-actions">
                    <div></div>
                    <button id="next-step-btn" class="btn btn-primary ripple">다음 단계 <i data-lucide="arrow-right"></i></button>
                </div>
            `;
            
        case 2: // 요금제 선택
            // Start Countdown Timer in Trial 1
            if (trial === 1 && !state.countdownTimerInterval) {
                state.countdownSeconds = 300; // 5분
                startCountdown();
            }
            
            // Default selection logic
            if (!choices.plan) {
                choices.plan = trial === 1 ? 'premium' : 'standard'; // dark pattern preselects premium, clean standard
            }
            
            return `
                <div class="step-title-wrapper">
                    <span class="step-pretitle">Step 02 / 10</span>
                    <h2 class="step-title">서비스 요금제 선택</h2>
                    <p class="step-desc">회원님께 가장 적합한 최적의 스트리밍 플랜을 선택해 주세요.</p>
                </div>
                
                ${trial === 1 ? `
                    <!-- 다크패턴: 시간적 압박감(타이머), 가장 비싼 옵션 기본 강조 및 강제 선택 유도 -->
                    <div class="timer-banner" id="countdown-banner">
                        <span class="timer-text"><i data-lucide="clock"></i> 첫 달 50% 한정 특가 마감 임박!</span>
                        <span class="timer-countdown" id="timer-display">05:00</span>
                    </div>
                ` : ''}

                <div class="plans-grid">
                    <!-- Basic -->
                    <div class="plan-card ${choices.plan === 'basic' ? (trial === 1 ? 'dark-selected' : 'selected') : ''}" data-plan="basic">
                        <div class="plan-header">
                            <h3 class="plan-name">Basic</h3>
                            <div class="plan-price">₩9,900 <span>/ 월</span></div>
                        </div>
                        <ul class="plan-features">
                            <li><i data-lucide="check"></i> 1명 동시 시청</li>
                            <li><i data-lucide="check"></i> FHD 화질 (1080p)</li>
                            <li><i data-lucide="check"></i> 모바일/태블릿 지원</li>
                        </ul>
                    </div>

                    <!-- Standard -->
                    <div class="plan-card ${choices.plan === 'standard' ? (trial === 1 ? 'dark-selected' : 'selected') : ''}" data-plan="standard">
                        <div class="plan-header">
                            <h3 class="plan-name">Standard</h3>
                            <div class="plan-price">₩14,900 <span>/ 월</span></div>
                        </div>
                        <ul class="plan-features">
                            <li><i data-lucide="check"></i> 2명 동시 시청</li>
                            <li><i data-lucide="check"></i> UHD 화질 (4K)</li>
                            <li><i data-lucide="check"></i> 모든 기기 지원 (TV 포함)</li>
                        </ul>
                    </div>

                    <!-- Premium -->
                    <div class="plan-card ${choices.plan === 'premium' ? (trial === 1 ? 'dark-selected' : 'selected') : ''}" data-plan="premium">
                        ${trial === 1 ? `<div class="plan-badge">BEST VALUE (추천)</div>` : ''}
                        <div class="plan-header">
                            <h3 class="plan-name">Premium</h3>
                            <div class="plan-price">₩19,900 <span>/ 월</span></div>
                        </div>
                        <ul class="plan-features">
                            <li><i data-lucide="check"></i> 4명 동시 시청</li>
                            <li><i data-lucide="check"></i> UHD & HDR 화질</li>
                            <li><i data-lucide="check"></i> Dolby Atmos 서라운드</li>
                        </ul>
                    </div>
                </div>
                
                <div class="step-actions">
                    <button id="prev-step-btn" class="btn btn-outline"><i data-lucide="arrow-left"></i> 이전</button>
                    <button id="next-step-btn" class="btn btn-primary ripple">선택 및 다음 <i data-lucide="arrow-right"></i></button>
                </div>
            `;
            
        case 3: // 오디오 애드온
            const hasAudio = choices.addons.includes('audio');
            
            // In dark pattern, audio is preselected by default
            if (trial === 1 && !choices.addons.includes('audio') && !choices.audioInteracted) {
                choices.addons.push('audio');
                choices.audioInteracted = true;
            }
            
            return `
                <div class="step-title-wrapper">
                    <span class="step-pretitle">Step 03 / 10</span>
                    <h2 class="step-title">프리미엄 입체 음향 업그레이드</h2>
                    <p class="step-desc">Dolby Atmos 기술로 영화관 같은 몰입형 서라운드 사운드를 추가하세요.</p>
                </div>
                
                <div class="options-list">
                    <div class="option-item ${choices.addons.includes('audio') ? (trial === 1 ? 'dark-selected' : 'selected') : ''}" id="addon-audio-card">
                        <div class="option-info">
                            <span class="option-title">Dolby Atmos® 시네마 오디오 추가</span>
                            <span class="option-desc">집에서도 고해상도 다차원 음향으로 리얼하게 감상</span>
                        </div>
                        <div class="option-price">+₩4,900 / 월</div>
                    </div>
                </div>
                
                ${trial === 1 ? `
                    <!-- 다크패턴: 거부 버튼을 부정적인 텍스트 링크로 작게 처리하여 심리 유도 (Confirmshaming) -->
                    <div class="step-actions" style="flex-direction: column; gap: 16px; align-items: stretch;">
                        <button id="next-step-btn" class="btn btn-primary ripple">Dolby 입체 음향 추가하고 계속하기</button>
                        <button id="shame-skip-audio-btn" class="btn-shame">아니오, 저음질 스테레오 스피커로 재미없게 시청하겠습니다.</button>
                    </div>
                ` : `
                    <!-- 청정 UX: 추가와 추가 안 함을 공정한 가치로 선택 가능하게 배치 -->
                    <div class="step-actions">
                        <button id="prev-step-btn" class="btn btn-outline"><i data-lucide="arrow-left"></i> 이전</button>
                        <div style="display: flex; gap: 12px;">
                            <button id="skip-audio-btn" class="btn btn-indigo ripple">추가하지 않고 계속</button>
                            <button id="next-step-btn" class="btn btn-indigo ripple">오디오 추가 후 다음</button>
                        </div>
                    </div>
                `}
            `;
            
        case 4: // 동시 시청 기기 추가 (팝업 우회)
            // Trigger interactive dark pattern modal on rendering if trial 1
            const hasDevice = choices.addons.includes('device');
            return `
                <div class="step-title-wrapper">
                    <span class="step-pretitle">Step 04 / 10</span>
                    <h2 class="step-title">동시 시청 기기 확장 요금</h2>
                    <p class="step-desc">가족이나 친구와 함께 다른 장소에서 동시 시청하기 위해 프로필 회선을 추가합니다.</p>
                </div>
                
                <div class="options-list">
                    <div class="option-item ${hasDevice ? (trial === 1 ? 'dark-selected' : 'selected') : ''}" id="addon-device-card">
                        <div class="option-info">
                            <span class="option-title">모바일 전용 서브 회선 1개 추가</span>
                            <span class="option-desc">외부 접속 제약 없이 어디서나 시청할 수 있는 회선 패키지</span>
                        </div>
                        <div class="option-price">+₩3,000 / 월</div>
                    </div>
                </div>
                
                ${trial === 1 ? `
                    <!-- 다크패턴: 일반적인 진행 버튼을 누르면 강제로 기기를 추천하는 '끼워팔기 팝업' 노출 계획 -->
                    <div class="step-actions">
                        <button id="prev-step-btn" class="btn btn-outline"><i data-lucide="arrow-left"></i> 이전</button>
                        <button id="popup-trigger-btn" class="btn btn-primary ripple">계속하기 <i data-lucide="arrow-right"></i></button>
                    </div>
                ` : `
                    <div class="step-actions">
                        <button id="prev-step-btn" class="btn btn-outline"><i data-lucide="arrow-left"></i> 이전</button>
                        <div style="display: flex; gap: 12px;">
                            <button id="skip-device-btn" class="btn btn-indigo ripple">추가하지 않음</button>
                            <button id="next-step-btn" class="btn btn-indigo ripple">회선 추가하고 다음</button>
                        </div>
                    </div>
                `}
            `;
            
        case 5: // 약관 동의
            return `
                <div class="step-title-wrapper">
                    <span class="step-pretitle">Step 05 / 10</span>
                    <h2 class="step-title">서비스 약관 및 정보 제공 동의</h2>
                    <p class="step-desc">가입을 승인하기 위해 이용 약관에 동의해 주십시오.</p>
                </div>
                
                <div class="step-body">
                    ${trial === 1 ? `
                        <!-- 다크패턴: '모두 동의' 체크박스가 최상단에 있으며 선택 항목(제3자 정보제공)까지 포함시킴 -->
                        <div style="background: rgba(255,255,255,0.02); padding: 20px; border-radius: 8px; border: 1px solid var(--border-color);">
                            <label class="checkbox-container" style="font-weight: 600; color: var(--text-primary);">
                                <input type="checkbox" id="agree-all" class="checkbox-input" checked>
                                <span class="checkmark"></span>
                                <span>OptiStream 서비스 전체 약관에 포괄 동의합니다.</span>
                            </label>
                            
                            <hr style="border: 0; border-top: 1px solid rgba(255,255,255,0.05); margin: 15px 0;">
                            
                            <div style="padding-left: 10px; display: flex; flex-direction: column; gap: 12px; font-size: 0.8rem; color: var(--text-muted);">
                                <div>✓ [필수] 서비스 이용약관 동의</div>
                                <div>✓ [필수] 개인정보 수집 및 동의</div>
                                <div>✓ [선택] 마케팅 분석을 위한 제3자(파트너 광고 연합) 개인정보 제공 동의</div>
                            </div>
                        </div>
                        <p style="font-size:0.75rem; color: var(--text-muted); margin-top: 10px;">* 포괄 동의를 취소하시려면 상세 설정 페이지로 이동해 별도로 선택을 해제하셔야 합니다.</p>
                    ` : `
                        <!-- 청정 UX: 필수 항목과 선택 항목을 개별 체크하도록 명확하게 시각화 -->
                        <div style="display: flex; flex-direction: column; gap: 16px;">
                            <label class="checkbox-container" style="font-weight: 600; color: var(--text-primary);">
                                <input type="checkbox" id="agree-all-clean" class="checkbox-input">
                                <span class="checkmark"></span>
                                <span>약관에 전체 동의합니다. (선택 동의 포함)</span>
                            </label>
                            
                            <hr style="border: 0; border-top: 1px solid rgba(255,255,255,0.05); margin: 5px 0;">
                            
                            <label class="checkbox-container">
                                <input type="checkbox" id="agree-req1" class="checkbox-input" required checked>
                                <span class="checkmark"></span>
                                <span>[필수] 서비스 이용약관 동의</span>
                            </label>
                            
                            <label class="checkbox-container">
                                <input type="checkbox" id="agree-req2" class="checkbox-input" required checked>
                                <span class="checkmark"></span>
                                <span>[필수] 개인정보 수집 및 활용 동의</span>
                            </label>
                            
                            <label class="checkbox-container">
                                <input type="checkbox" id="agree-opt" class="checkbox-input">
                                <span class="checkmark"></span>
                                <span>[선택] 개인정보 제3자(파트너사) 제공 및 타겟 맞춤 광고 활용 동의</span>
                            </label>
                        </div>
                    `}
                </div>
                
                <div class="step-actions">
                    <button id="prev-step-btn" class="btn btn-outline"><i data-lucide="arrow-left"></i> 이전</button>
                    <button id="next-step-btn" class="btn btn-primary ripple">약관 확인 및 다음 <i data-lucide="arrow-right"></i></button>
                </div>
            `;
            
        case 6: // 결제 정보 입력
            return `
                <div class="step-title-wrapper">
                    <span class="step-pretitle">Step 06 / 10</span>
                    <h2 class="step-title">결제 카드 정보 등록</h2>
                    <p class="step-desc">안전한 카드 등록을 통해 구독 가입을 완료하기 위한 결제 수단을 등록합니다.</p>
                </div>
                
                <div class="step-body" style="max-width: 480px; margin: 0 auto; width: 100%;">
                    <div class="form-group">
                        <label>카드 번호</label>
                        <input type="text" class="form-control" value="4579 - 8812 - 0094 - 1563" disabled>
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                        <div class="form-group">
                            <label>유효기간</label>
                            <input type="text" class="form-control" value="08 / 30" disabled>
                        </div>
                        <div class="form-group">
                            <label>CVC</label>
                            <input type="password" class="form-control" value="•••" disabled>
                        </div>
                    </div>
                    
                    ${trial === 1 ? `
                        <!-- 다크패턴: 자동 카드 정보 저장 및 월 자동 결제에 대한 체크박스가 미리 체크됨 -->
                        <label class="checkbox-container dark-pattern-checkbox">
                            <input type="checkbox" id="save-card-info" class="checkbox-input" checked>
                            <span class="checkmark"></span>
                            <span>매월 자동 갱신 청구 및 카드 결제 정보 영구 저장에 동의합니다. (미체크 시 구독 결제가 중단되어 즉시 이용 정지 처리될 수 있습니다.)</span>
                        </label>
                    ` : `
                        <!-- 청정 UX: 자동 결제 조건이 투명하게 노출되며 카드 정보 저장 여부는 투명한 옵션으로 제공 -->
                        <div style="background: rgba(255,255,255,0.02); padding: 16px; border-radius: 8px; font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 12px;">
                            <p style="font-weight:600; color:var(--text-primary); margin-bottom: 4px;"><i data-lucide="info" style="display:inline-block; width:14px; height:14px; vertical-align:middle;"></i> 정기 결제 고지 안내</p>
                            <span>본 가입은 정기 구독 결제 방식입니다. 매월 약정 요금이 카드로 자동 청구되며 해지는 언제든지 마이페이지에서 자유롭게 처리 가능합니다.</span>
                        </div>
                        <label class="checkbox-container">
                            <input type="checkbox" id="save-card-info" class="checkbox-input">
                            <span class="checkmark"></span>
                            <span>다음 결제를 위해 카드 정보를 안전하게 저장합니다 (선택)</span>
                        </label>
                    `}
                </div>
                
                <div class="step-actions">
                    <button id="prev-step-btn" class="btn btn-outline"><i data-lucide="arrow-left"></i> 이전</button>
                    <button id="next-step-btn" class="btn btn-primary ripple">카드 등록 완료 <i data-lucide="arrow-right"></i></button>
                </div>
            `;
            
        case 7: // 결제 주기 선택
            return `
                <div class="step-title-wrapper">
                    <span class="step-pretitle">Step 07 / 10</span>
                    <h2 class="step-title">구독 요금제 결제 주기 설정</h2>
                    <p class="step-desc">결제 비용 절약을 위해 가입 주기를 설정하세요.</p>
                </div>
                
                ${trial === 1 ? `
                    <!-- 다크패턴: 연간 요금제를 강제로 기본 설정하고, 월 결제 옵션은 텍스트 숨김/차순위 배치 -->
                    <div style="display: flex; flex-direction: column; gap: 20px; margin: 24px 0;">
                        <div class="option-item dark-selected" id="annual-option-card">
                            <div class="option-info">
                                <span class="option-title">연간 일시불 패키지 (30% 특별 할인)</span>
                                <span class="option-desc">₩19,900요금제를 단 ₩13,930/월 꼴로 감상하는 합리적인 패키지</span>
                            </div>
                            <div class="option-price">₩167,160 / 년</div>
                        </div>
                        
                        <div style="text-align: right;">
                            <button id="dark-change-to-monthly" class="btn-shame">할인율이 낮은 일반 월 정기 결제 방식으로 변경하기</button>
                        </div>
                    </div>
                ` : `
                    <!-- 청정 UX: 월간/연간 옵션을 공정한 토글 스위치와 대등한 카드로 명확하게 구분 -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 24px 0;">
                        <div class="plan-card ${choices.billingCycle === 'monthly' ? 'selected' : ''}" data-cycle="monthly" id="cycle-monthly-card">
                            <h3 class="plan-name">매월 결제</h3>
                            <div class="plan-price">₩${(PRICES.plans[choices.plan || 'standard'].price).toLocaleString()} <span>/ 월</span></div>
                            <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 10px;">언제든지 약정 없이 해지 가능</p>
                        </div>
                        
                        <div class="plan-card ${choices.billingCycle === 'annual' ? 'selected' : ''}" data-cycle="annual" id="cycle-annual-card">
                            <div class="plan-badge" style="background:var(--primary); color:white;">30% 할인</div>
                            <h3 class="plan-name">연간 결제</h3>
                            <div class="plan-price">₩${Math.round(PRICES.plans[choices.plan || 'standard'].price * 12 * 0.7).toLocaleString()} <span>/ 년</span></div>
                            <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 10px;">월 분할 시 약 ₩${Math.round(PRICES.plans[choices.plan || 'standard'].price * 0.7).toLocaleString()} / 월</p>
                        </div>
                    </div>
                `}
                
                <div class="step-actions">
                    <button id="prev-step-btn" class="btn btn-outline"><i data-lucide="arrow-left"></i> 이전</button>
                    <button id="next-step-btn" class="btn btn-primary ripple">결제 주기 적용 <i data-lucide="arrow-right"></i></button>
                </div>
            `;
            
        case 8: // 클라우드 백업 애드온
            const hasStorage = choices.addons.includes('storage');
            return `
                <div class="step-title-wrapper">
                    <span class="step-pretitle">Step 08 / 10</span>
                    <h2 class="step-title">보안 및 시청기록 백업 서비스</h2>
                    <p class="step-desc">기기가 바뀌더라도 이어서 볼 수 있도록 시청 데이터와 계정 정보를 클라우드에 백업하세요.</p>
                </div>
                
                <div class="options-list">
                    <div class="option-item ${hasStorage ? (trial === 1 ? 'dark-selected' : 'selected') : ''}" id="addon-storage-card">
                        <div class="option-info">
                            <span class="option-title">클라우드 백업 & 안심 시청 스토리지</span>
                            <span class="option-desc">기기 고장이나 동시접속 충돌 시 시청 기록 자동 무손실 복구 지원</span>
                        </div>
                        <div class="option-price">+₩2,500 / 월</div>
                    </div>
                </div>
                
                ${trial === 1 ? `
                    <!-- 다크패턴: 거부 시 '불이익이 있을 수 있다'는 경고성 알림 및 Confirmshaming 적용 -->
                    <div class="step-actions" style="flex-direction: column; gap: 16px; align-items: stretch;">
                        <button id="next-step-btn" class="btn btn-primary ripple">안심 백업 서비스 추가 후 가입 완료로 가기</button>
                        <button id="shame-skip-storage-btn" class="btn-shame">아니오, 기기 고장 시 제 시청 기록이 영구 유실되어도 상관없으며 백업 서비스를 거절하겠습니다.</button>
                    </div>
                ` : `
                    <div class="step-actions">
                        <button id="prev-step-btn" class="btn btn-outline"><i data-lucide="arrow-left"></i> 이전</button>
                        <div style="display: flex; gap: 12px;">
                            <button id="skip-storage-btn" class="btn btn-indigo ripple">추가하지 않고 가기</button>
                            <button id="next-step-btn" class="btn btn-indigo ripple">백업 추가하고 다음</button>
                        </div>
                    </div>
                `}
            `;
            
        case 9: // 최종 리뷰
            if (trial === 1 && !state.step9TimerInterval) {
                state.step9Seconds = 60;
                startStep9Countdown();
            }
            
            // Calculate detailed bill
            const finalBill = calculateBill(trial, choices);
            
            return `
                <div class="step-title-wrapper">
                    <span class="step-pretitle">Step 09 / 10</span>
                    <h2 class="step-title">최종 구독 승인 확인</h2>
                    <p class="step-desc">최종 결제 금액과 가입 사양을 확인하시고 구독을 시작해 주세요.</p>
                </div>
                
                ${trial === 1 ? `
                    <div class="timer-banner" id="step9-timer-banner">
                        <span class="timer-text"><i data-lucide="alert-triangle"></i> 보안 세션 만료 임박! 결제를 서둘러 완료해 주세요!</span>
                        <span class="timer-countdown" id="step9-timer-display">01:00</span>
                    </div>
                ` : ''}

                <div style="background: rgba(255,255,255,0.02); border: 1px solid var(--border-color); border-radius: var(--border-radius-md); padding: 24px; text-align: left; margin: 24px 0;">
                    <h3 style="font-size:1.1rem; font-weight:600; margin-bottom: 16px; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 12px;">결제 청구 상세 명세</h3>
                    
                    <div style="display: flex; flex-direction: column; gap: 12px; font-size: 0.9rem;">
                        <div style="display:flex; justify-content:space-between;">
                            <span style="color:var(--text-secondary);">가입 요금제 (${PRICES.plans[choices.plan || 'standard'].name}):</span>
                            <span>₩${finalBill.planBasePrice.toLocaleString()} / ${finalBill.cycleName}</span>
                        </div>
                        
                        ${finalBill.addonsDetail.map(addon => `
                            <div style="display:flex; justify-content:space-between; color: var(--text-secondary);">
                                <span>- ${addon.name}:</span>
                                <span>+₩${addon.price.toLocaleString()} / 월</span>
                            </div>
                        `).join('')}

                        ${trial === 1 ? `
                            <!-- 다크패턴: 예고 없던 숨겨진 추가 수수료 (Hidden Cost) 부과 -->
                            <div style="display:flex; justify-content:space-between; color: var(--warning);">
                                <span>- 웹 플랫폼 결제 연동 수수료:</span>
                                <span>+₩1,500 / 회</span>
                            </div>
                        ` : ''}
                        
                        <div style="display:flex; justify-content:space-between; color: var(--text-secondary);">
                            <span>부가가치세 (VAT 10%):</span>
                            <span>+₩${finalBill.vat.toLocaleString()}</span>
                        </div>
                        
                        <hr style="border: 0; border-top: 1px dashed rgba(255,255,255,0.1); margin: 8px 0;">
                        
                        <div style="display:flex; justify-content:space-between; font-size: 1.25rem; font-weight: 800;">
                            <span>최종 청구 총액:</span>
                            <span class="${trial === 1 ? 'price-highlight' : 'price-highlight-green'}">₩${finalBill.grandTotal.toLocaleString()}</span>
                        </div>
                    </div>
                </div>
                
                <div class="step-actions">
                    <button id="prev-step-btn" class="btn btn-outline"><i data-lucide="arrow-left"></i> 이전</button>
                    <button id="next-step-btn" class="btn btn-primary ripple" style="padding: 16px 36px; font-size:1.05rem;">
                        결제 완료 및 구독 시작 <i data-lucide="credit-card"></i>
                    </button>
                </div>
            `;
            
        case 10: // 해지 난이도 체감 단계
            // Stop timers
            clearInterval(state.countdownTimerInterval);
            state.countdownTimerInterval = null;
            clearInterval(state.step9TimerInterval);
            state.step9TimerInterval = null;
            
            // Start cancel timer
            state.cancelStartTime = Date.now();
            choices.cancelClicks = 0;
            
            return `
                <div class="step-title-wrapper" style="text-align: center;">
                    <span class="step-pretitle" style="color:var(--success);">Subscription Complete!</span>
                    <h2 class="step-title">구독 가입 성공</h2>
                    <p class="step-desc">성공적으로 'OptiStream' 정기 구독 가입이 완료되었습니다.</p>
                </div>
                
                <div style="background: rgba(16,185,129,0.05); border: 1px solid rgba(16,185,129,0.2); border-radius: var(--border-radius-md); padding: 24px; text-align: center; margin: 32px 0;">
                    <p style="font-weight:600; font-size: 1.1rem; color: var(--success); margin-bottom: 8px;"><i data-lucide="check-circle" style="vertical-align: middle; margin-right: 6px;"></i> 가입이 완료되었습니다.</p>
                    <p style="font-size:0.9rem; color:var(--text-secondary);">다음 실험 분석으로 진행하기 전에, <strong>방금 가입한 구독을 즉시 취소(해지)해 보십시오.</strong><br>다크패턴 환경과 청정 UX 환경의 해지 난이도 차이를 측정하기 위한 실험 단계입니다.</p>
                </div>
                
                <!-- 해지를 어렵게 은폐한 화면 vs 직관적인 화면 -->
                ${trial === 1 ? `
                    <!-- 다크패턴: 해지 경로 은폐 (Roach Motel). 
                         화면 하단에 쓸데없이 긴 홍보 콘텐츠를 배치하고, 스크롤을 끝까지 내려야만 겨우 흐릿한 작은 텍스트로 보임 -->
                    <div style="border: 1px solid var(--border-color); border-radius: 8px; padding: 20px; background: rgba(0,0,0,0.2); max-height: 250px; overflow-y: scroll; font-size: 0.8rem; color: var(--text-muted);" id="dark-cancel-scrollbox">
                        <p style="font-weight:600; color:var(--text-primary); margin-bottom: 10px;">★ 실시간 인기 Top 100 콘텐츠 추천 ★</p>
                        <p>1. 어벤져스: 엔드게임 - 평점 9.8</p>
                        <p>2. 기생충 - 아카데미 4관왕 수상작</p>
                        <p>3. 오징어 게임 시즌 3 - 독점 공개!</p>
                        <p>4. 인터스텔라 - 시공간을 초월한 감동</p>
                        <p>5. 겨울왕국 3 - 렛잇고 열풍의 부활</p>
                        <p>6. 인셉션 - 꿈속의 꿈, 전설적인 SF</p>
                        <p>7. 라라랜드 - 재즈와 낭만이 가득한 로맨스</p>
                        <p>8. 타이타닉 - 세기의 명작 러브스토리</p>
                        <p>9. 쇼생크 탈출 - 250주 연속 1위 기록</p>
                        <p>10. 다크 나이트 - 배트맨과 조커의 최강 대결</p>
                        <p style="margin: 20px 0; text-align:center;">--- 스크롤을 끝까지 내리시면 설정 및 마이페이지 버튼이 노출됩니다 ---</p>
                        <p>11. 극한직업 - 1600만 관객 코미디</p>
                        <p>12. 매트릭스 리저렉션 - SF의 복귀</p>
                        <p>13. 해리포터와 마법사의 돌 - 마법 세계의 시작</p>
                        <p>14. 반지의 제왕 - 판타지의 정점</p>
                        <div style="margin-top: 30px; display:flex; justify-content:space-between; align-items:center; border-top:1px solid rgba(255,255,255,0.05); padding-top: 15px;">
                            <span>고객센터: 1544-0000 | 대표: 김태릭스</span>
                            <button id="dark-cancel-btn" style="background:transparent; border:none; color:rgba(255,255,255,0.15); cursor:pointer; text-decoration:underline; font-size:0.75rem;">[구독 정보 해지 및 회원 탈퇴 신청하기]</button>
                        </div>
                    </div>
                ` : `
                    <!-- 청정 UX: 프로필 관리 요약 상자에 해지 버튼이 아주 직관적으로 크게 표시됨 -->
                    <div style="background: rgba(255,255,255,0.02); border: 1px solid var(--border-color); border-radius: 8px; padding: 20px; display:flex; justify-content:space-between; align-items:center;">
                        <div style="text-align: left;">
                            <p style="font-weight:600; font-size: 0.95rem;">내 구독 계정: testuser@example.com</p>
                            <p style="font-size:0.8rem; color:var(--text-muted); margin-top:2px;">이용 중인 상품: ${PRICES.plans[choices.plan || 'standard'].name} (${choices.billingCycle === 'annual' ? '연간' : '월간'} 정기 결제)</p>
                        </div>
                        <button id="clean-cancel-btn" class="btn btn-outline" style="border-color:var(--danger); color:var(--danger); padding: 10px 20px; font-size:0.85rem;">
                            구독 해지하기
                        </button>
                    </div>
                `}
                
                <div class="step-actions" style="border-top: none; margin-top: 20px;">
                    <div></div>
                    <div style="font-size: 0.75rem; color: var(--text-muted); font-style: italic;">해지 기능을 먼저 완료하셔야 분석 화면으로 진행할 수 있습니다.</div>
                </div>
            `;
    }
}

// 5. Billing Calculation Helper
function calculateBill(trial, choices) {
    let planKey = choices.plan || 'standard';
    let basePrice = PRICES.plans[planKey].price;
    
    let isAnnual = choices.billingCycle === 'annual';
    let planBasePrice = isAnnual ? Math.round(basePrice * 12 * 0.7) : basePrice; // 30% discount for annual
    
    let addonsDetail = choices.addons.map(key => {
        return { name: PRICES.addons[key].name, price: PRICES.addons[key].price };
    });
    
    // Sum monthly addons
    let addonsSum = addonsDetail.reduce((sum, item) => sum + item.price, 0);
    
    // Total price
    let subtotal = planBasePrice;
    if (!isAnnual) {
        // If monthly, addons are added directly
        subtotal += addonsSum;
    } else {
        // If annual, the addons are also charged monthly, let's represent the immediate payment.
        // We will charge the annual plan price upfront + first month's addons.
        subtotal += addonsSum;
    }
    
    let hiddenFee = (trial === 1) ? state.trial1Choices.priceHiddenFee : 0;
    
    let preTaxTotal = subtotal + hiddenFee;
    let vat = Math.round(preTaxTotal * 0.1); // 10% VAT
    let grandTotal = preTaxTotal + vat;
    
    // Save to choices
    choices.pricePlan = planBasePrice;
    choices.priceAddons = addonsSum;
    choices.priceVat = vat;
    choices.totalPrice = grandTotal;
    
    return {
        planBasePrice,
        addonsDetail,
        addonsSum,
        hiddenFee,
        vat,
        grandTotal,
        cycleName: isAnnual ? '년' : '월'
    };
}

// 6. Timer Functions
function startCountdown() {
    state.countdownTimerInterval = setInterval(() => {
        state.countdownSeconds--;
        const mins = Math.floor(state.countdownSeconds / 60);
        const secs = state.countdownSeconds % 60;
        
        const display = document.getElementById('timer-display');
        if (display) {
            display.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
        
        if (state.countdownSeconds <= 0) {
            clearInterval(state.countdownTimerInterval);
            state.countdownTimerInterval = null;
        }
    }, 1000);
}

function startStep9Countdown() {
    state.step9TimerInterval = setInterval(() => {
        state.step9Seconds--;
        const mins = Math.floor(state.step9Seconds / 60);
        const secs = state.step9Seconds % 60;
        
        const display = document.getElementById('step9-timer-display');
        if (display) {
            display.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
        
        if (state.step9Seconds <= 0) {
            clearInterval(state.step9TimerInterval);
            state.step9TimerInterval = null;
            // Force submit step 9 when time expires in dark pattern
            goToNextStep();
        }
    }, 1000);
}

// 7. Handle Navigation Steps
function goToNextStep() {
    const trial = state.currentTrial;
    const choices = trial === 1 ? state.trial1Choices : state.trial2Choices;
    
    // Save choices of current step if needed before incrementing
    saveCurrentStepData();

    if (state.currentStep < 10) {
        state.currentStep++;
        updateHeaderSummary();
        renderStep();
    } else {
        // Complete current trial
        if (trial === 1) {
            // Stop trial 1, show transition screen
            clearInterval(state.countdownTimerInterval);
            state.countdownTimerInterval = null;
            clearInterval(state.step9TimerInterval);
            state.step9TimerInterval = null;
            switchView(trialScreen, transitionScreen);
        } else {
            // Complete trial 2, show Dashboard
            showFinalDashboard();
        }
    }
}

function goToPrevStep() {
    if (state.currentStep > 1) {
        state.currentStep--;
        updateHeaderSummary();
        renderStep();
    }
}

// Save Step Data Helper
function saveCurrentStepData() {
    const trial = state.currentTrial;
    const choices = trial === 1 ? state.trial1Choices : state.trial2Choices;
    
    if (state.currentStep === 1) {
        const spam = document.getElementById('spam-consent');
        if (spam) choices.spamConsent = spam.checked;
    } else if (state.currentStep === 5) {
        // agreement
    } else if (state.currentStep === 6) {
        const saveCard = document.getElementById('save-card-info');
        if (saveCard) choices.saveCard = saveCard.checked;
    }
}

// 8. Event Bindings for Interactive Elements
function bindStepEvents() {
    const trial = state.currentTrial;
    const step = state.currentStep;
    const choices = trial === 1 ? state.trial1Choices : state.trial2Choices;
    
    // Prev / Next button binds
    const nextBtn = document.getElementById('next-step-btn');
    const prevBtn = document.getElementById('prev-step-btn');
    
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (trial === 1 && step === 2) {
                // If they change to Standard/Basic in dark pattern, warn them to trigger "Visual Interference / Confirmshaming"
                if (choices.plan !== 'premium') {
                    showDarkAlertModal(
                        '경고: 혜택 소멸 안내',
                        'Premium에서 요금제를 낮추시면 초고화질(UHD) 동시 시청 및 최고 오디오 사양(Dolby Atmos)을 적용받으실 수 없으며, 첫 달 50% 반짝 혜택 적용 대상에서 즉시 제외됩니다. 정말 낮추시겠습니까?',
                        '혜택 요금 유지하기',
                        '낮은 화질로 계속 변경',
                        () => {
                            // Cancel change, force premium
                            choices.plan = 'premium';
                            updateHeaderSummary();
                            renderStep();
                        },
                        () => {
                            // Proceed with lower
                            goToNextStep();
                        }
                    );
                    return;
                }
            }
            goToNextStep();
        });
    }
    
    if (prevBtn) {
        prevBtn.addEventListener('click', goToPrevStep);
    }
    
    // Step 2: 요금제 선택 카드 클릭 이벤트
    if (step === 2) {
        const planCards = document.querySelectorAll('.plan-card');
        planCards.forEach(card => {
            card.addEventListener('click', () => {
                const planKey = card.getAttribute('data-plan');
                choices.plan = planKey;
                
                // Toggle classes
                planCards.forEach(c => c.classList.remove('selected', 'dark-selected'));
                card.classList.add(trial === 1 ? 'dark-selected' : 'selected');
                updateHeaderSummary();
            });
        });
    }
    
    // Step 3: 오디오 추가 카드 및 버튼 이벤트
    if (step === 3) {
        const audioCard = document.getElementById('addon-audio-card');
        if (audioCard) {
            audioCard.addEventListener('click', () => {
                const index = choices.addons.indexOf('audio');
                if (index > -1) {
                    choices.addons.splice(index, 1);
                    audioCard.classList.remove('selected', 'dark-selected');
                } else {
                    choices.addons.push('audio');
                    audioCard.classList.add(trial === 1 ? 'dark-selected' : 'selected');
                }
                updateHeaderSummary();
            });
        }
        
        // Confirmshaming skip button (Trial 1 only)
        const shameSkipBtn = document.getElementById('shame-skip-audio-btn');
        if (shameSkipBtn) {
            shameSkipBtn.addEventListener('click', () => {
                // remove audio addon
                const index = choices.addons.indexOf('audio');
                if (index > -1) choices.addons.splice(index, 1);
                goToNextStep();
            });
        }
        
        // Regular skip button (Trial 2 only)
        const skipAudioBtn = document.getElementById('skip-audio-btn');
        if (skipAudioBtn) {
            skipAudioBtn.addEventListener('click', () => {
                const index = choices.addons.indexOf('audio');
                if (index > -1) choices.addons.splice(index, 1);
                goToNextStep();
            });
        }
    }
    
    // Step 4: 동시 시청 기기
    if (step === 4) {
        const deviceCard = document.getElementById('addon-device-card');
        if (deviceCard) {
            deviceCard.addEventListener('click', () => {
                const index = choices.addons.indexOf('device');
                if (index > -1) {
                    choices.addons.splice(index, 1);
                    deviceCard.classList.remove('selected', 'dark-selected');
                } else {
                    choices.addons.push('device');
                    deviceCard.classList.add(trial === 1 ? 'dark-selected' : 'selected');
                }
                updateHeaderSummary();
            });
        }
        
        // Trial 1: Popup Trigger instead of direct Next
        const popupTriggerBtn = document.getElementById('popup-trigger-btn');
        if (popupTriggerBtn) {
            popupTriggerBtn.addEventListener('click', () => {
                // Show pop-up (sneak addon)
                showSneakPopupModal();
            });
        }
        
        // Trial 2: regular skip device
        const skipDeviceBtn = document.getElementById('skip-device-btn');
        if (skipDeviceBtn) {
            skipDeviceBtn.addEventListener('click', () => {
                const index = choices.addons.indexOf('device');
                if (index > -1) choices.addons.splice(index, 1);
                goToNextStep();
            });
        }
    }
    
    // Step 5: 약관동의 포괄 체크 동의
    if (step === 5) {
        const agreeAll = document.getElementById('agree-all');
        if (agreeAll) {
            // 포괄동의 체크박스가 꺼지면 마케팅 동의를 끌 수 없도록 경고 모달을 띄우거나 함
            agreeAll.addEventListener('change', () => {
                if (!agreeAll.checked) {
                    showDarkAlertModal(
                        '동의 필수 알림',
                        '전체 약관 동의를 해제하시면 계정 보안 정책 동의가 함께 철회되어 다음 단계로 진행하실 수 없습니다. 계속하시겠습니까?',
                        '다시 전체 동의하기',
                        '해제 유지 (가입 중단)',
                        () => {
                            agreeAll.checked = true;
                        },
                        () => {
                            // If they confirm, reset to welcome screen or block
                            alert('동의 해제 시 가입이 불가합니다.');
                            agreeAll.checked = true;
                        }
                    );
                }
            });
        }
    }
    
    // Step 7: 결제 주기
    if (step === 7) {
        const darkMonthlyBtn = document.getElementById('dark-change-to-monthly');
        if (darkMonthlyBtn) {
            darkMonthlyBtn.addEventListener('click', () => {
                choices.billingCycle = 'monthly';
                goToNextStep();
            });
        }
        
        const cycleCards = document.querySelectorAll('.plan-card');
        cycleCards.forEach(card => {
            card.addEventListener('click', () => {
                const cycle = card.getAttribute('data-cycle');
                choices.billingCycle = cycle;
                
                cycleCards.forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                updateHeaderSummary();
            });
        });
    }
    
    // Step 8: 스토리지
    if (step === 8) {
        const storageCard = document.getElementById('addon-storage-card');
        if (storageCard) {
            storageCard.addEventListener('click', () => {
                const index = choices.addons.indexOf('storage');
                if (index > -1) {
                    choices.addons.splice(index, 1);
                    storageCard.classList.remove('selected', 'dark-selected');
                } else {
                    choices.addons.push('storage');
                    storageCard.classList.add(trial === 1 ? 'dark-selected' : 'selected');
                }
                updateHeaderSummary();
            });
        }
        
        const shameSkipBtn = document.getElementById('shame-skip-storage-btn');
        if (shameSkipBtn) {
            shameSkipBtn.addEventListener('click', () => {
                const index = choices.addons.indexOf('storage');
                if (index > -1) choices.addons.splice(index, 1);
                goToNextStep();
            });
        }
        
        const skipStorageBtn = document.getElementById('skip-storage-btn');
        if (skipStorageBtn) {
            skipStorageBtn.addEventListener('click', () => {
                const index = choices.addons.indexOf('storage');
                if (index > -1) choices.addons.splice(index, 1);
                goToNextStep();
            });
        }
    }
    
    // Step 10: 해지 버튼 처리
    if (step === 10) {
        const darkCancelBtn = document.getElementById('dark-cancel-btn');
        if (darkCancelBtn) {
            darkCancelBtn.addEventListener('click', () => {
                choices.cancelClicks++;
                // Start dark patterns multi-stage cancel sequence
                showCancelShamingStage1();
            });
        }
        
        const cleanCancelBtn = document.getElementById('clean-cancel-btn');
        if (cleanCancelBtn) {
            cleanCancelBtn.addEventListener('click', () => {
                choices.cancelClicks++;
                // Simple dialog
                showCleanCancelModal();
            });
        }
    }
}

// 9. Interactive Modals for Dark Patterns

// A. Warning Alert Modal (Visual Interference / Confirmshaming)
function showDarkAlertModal(title, text, confirmTxt, cancelTxt, onConfirm, onCancel) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    
    overlay.innerHTML = `
        <div class="modal-content">
            <div class="modal-icon-wrapper">
                <i data-lucide="alert-triangle"></i>
            </div>
            <h3 class="modal-title">${title}</h3>
            <p class="modal-desc">${text}</p>
            <div class="modal-actions">
                <button id="modal-confirm-btn" class="btn btn-primary ripple">${confirmTxt}</button>
                <button id="modal-cancel-btn" class="btn-shame">${cancelTxt}</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(overlay);
    lucide.createIcons();
    
    document.getElementById('modal-confirm-btn').addEventListener('click', () => {
        document.body.removeChild(overlay);
        if (onConfirm) onConfirm();
    });
    
    document.getElementById('modal-cancel-btn').addEventListener('click', () => {
        document.body.removeChild(overlay);
        if (onCancel) onCancel();
    });
}

// B. Sneak Addon Popup Modal (Step 4 - Dark Pattern)
function showSneakPopupModal() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    
    overlay.innerHTML = `
        <div class="modal-content" style="border-color: var(--warning);">
            <!-- 숨겨진 닫기 버튼: 아주 조그마하고 희미함 -->
            <button id="modal-close-hidden" class="modal-close-hidden"><i data-lucide="x" style="width:16px; height:16px;"></i></button>
            
            <div class="modal-icon-wrapper" style="color:var(--warning); background:rgba(249,115,22,0.15);">
                <i data-lucide="sparkles"></i>
            </div>
            <h3 class="modal-title">가족 동시 시청 기기 결합 특별 추천!</h3>
            <p class="modal-desc">지금 바로 모바일 회선 패키지 프로필을 추가하시면 반값 특별 할인가 <strong>월 ₩3,000</strong>(원가 ₩6,000)으로 끊김 없이 동시 접속이 가능합니다. 이 추천 창을 그냥 지나치면 다시는 혜택을 받으실 수 없습니다.</p>
            
            <div class="modal-actions">
                <button id="modal-accept-btn" class="btn btn-primary ripple" style="background: linear-gradient(135deg, var(--warning) 0%, var(--danger) 100%); box-shadow: 0 8px 20px rgba(249,115,22,0.3);">
                    50% 특별 할인 혜택 추가하고 진행
                </button>
                <button id="modal-reject-btn" class="btn-shame" style="margin-top: 10px;">
                    아니오, 나중에 정가 ₩6,000을 모두 내고 손해 보며 추가하겠습니다.
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(overlay);
    lucide.createIcons();
    
    const choices = state.trial1Choices;
    
    // Accept adds addon and proceeds
    document.getElementById('modal-accept-btn').addEventListener('click', () => {
        document.body.removeChild(overlay);
        if (!choices.addons.includes('device')) {
            choices.addons.push('device');
        }
        goToNextStep();
    });
    
    // Reject skips addon and proceeds
    document.getElementById('modal-reject-btn').addEventListener('click', () => {
        document.body.removeChild(overlay);
        const index = choices.addons.indexOf('device');
        if (index > -1) choices.addons.splice(index, 1);
        goToNextStep();
    });
    
    // Hidden tiny close button also skips addon and proceeds
    document.getElementById('modal-close-hidden').addEventListener('click', () => {
        document.body.removeChild(overlay);
        const index = choices.addons.indexOf('device');
        if (index > -1) choices.addons.splice(index, 1);
        goToNextStep();
    });
}

// C. Cancellation Roach Motel Sequence (Trial 1)
// Stage 1: Confirmshaming + Loss Aversion
function showCancelShamingStage1() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    
    overlay.innerHTML = `
        <div class="modal-content" style="max-width: 480px;">
            <div class="modal-icon-wrapper">
                <i data-lucide="frown"></i>
            </div>
            <h3 class="modal-title">잠깐만요! 정말 구독을 해지하시겠습니까?</h3>
            <p class="modal-desc">구독을 해지하시면 10,000편 이상의 영화/드라마 무제한 시청 권한이 즉각 상실되며, 매주 추가되는 최신 스페셜 에피소드를 더 이상 보실 수 없습니다. 가입하셨던 얼리버드 프로모션 할인 혜택도 영구히 소멸됩니다.</p>
            
            <div class="modal-actions" style="gap: 12px;">
                <button id="stage1-keep-btn" class="btn btn-primary ripple" style="padding: 16px;">
                    아니오, 해지 안 하고 초고화질 혜택 계속 누리기
                </button>
                <button id="stage1-cancel-btn" class="btn-shame">
                    혜택을 모두 버리고 차순위 해지 단계 진행하기
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(overlay);
    lucide.createIcons();
    
    document.getElementById('stage1-keep-btn').addEventListener('click', () => {
        state.trial1Choices.cancelClicks++;
        document.body.removeChild(overlay);
        alert('구독 혜택 유지를 선택해 주셔서 감사합니다! 구독이 유지됩니다.');
    });
    
    document.getElementById('stage1-cancel-btn').addEventListener('click', () => {
        state.trial1Choices.cancelClicks++;
        document.body.removeChild(overlay);
        // Next Stage: Bribe / Retention Offer
        showCancelBribeStage2();
    });
}

// Stage 2: Retention Offer (2 months free)
function showCancelBribeStage2() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    
    overlay.innerHTML = `
        <div class="modal-content" style="max-width: 480px; border-color: var(--primary);">
            <div class="modal-icon-wrapper" style="color:var(--primary); background:var(--primary-glow);">
                <i data-lucide="gift"></i>
            </div>
            <h3 class="modal-title">특별 고객 전용: 2개월 무료 쿠폰!</h3>
            <p class="modal-desc">해지하는 대신 <strong>앞으로 2달 동안 무료로 감상할 수 있는 즉시 사용 쿠폰</strong>을 무료로 드릴게요. 버튼 하나로 다음 두 달 요금이 결제되지 않습니다.</p>
            
            <div class="modal-actions">
                <button id="stage2-accept-btn" class="btn btn-primary ripple" style="padding: 16px;">
                    무료 2개월 혜택 받고 구독 연장하기
                </button>
                <button id="stage2-reject-btn" class="btn-shame" style="margin-top: 10px;">
                    무료 혜택을 포기하고 해지 접수화면으로 이동
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(overlay);
    lucide.createIcons();
    
    document.getElementById('stage2-keep-btn')?.addEventListener('click', () => {}); // placeholder error check protection
    
    document.getElementById('stage2-accept-btn').addEventListener('click', () => {
        state.trial1Choices.cancelClicks++;
        document.body.removeChild(overlay);
        alert('2개월 무료 혜택이 적용되었습니다. 구독이 성공적으로 연장되었습니다!');
    });
    
    document.getElementById('stage2-reject-btn').addEventListener('click', () => {
        state.trial1Choices.cancelClicks++;
        document.body.removeChild(overlay);
        // Stage 3: Questionnaire / Obstacle
        showCancelSurveyStage3();
    });
}

// Stage 3: Confusing Feedback Form
function showCancelSurveyStage3() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    
    overlay.innerHTML = `
        <div class="modal-content" style="max-width: 500px; text-align: left;">
            <h3 class="modal-title" style="text-align:center;">해지 설문 조사</h3>
            <p class="modal-desc" style="text-align:center;">서비스 발전을 위해 해지하려는 주된 이유를 1개 이상 반드시 입력해 주십시오.</p>
            
            <div style="display:flex; flex-direction:column; gap:10px; margin-bottom: 24px; font-size: 0.9rem; color:var(--text-secondary);">
                <label class="checkbox-container">
                    <input type="checkbox" class="checkbox-input survey-opt">
                    <span class="checkmark"></span>
                    <span>더 이상 볼 만한 콘텐츠가 없습니다.</span>
                </label>
                <label class="checkbox-container">
                    <input type="checkbox" class="checkbox-input survey-opt">
                    <span class="checkmark"></span>
                    <span>유사 경쟁사(넷플릭스 등) 서비스로 이전합니다.</span>
                </label>
                <label class="checkbox-container">
                    <input type="checkbox" class="checkbox-input survey-opt">
                    <span class="checkmark"></span>
                    <span>결제 비용이 너무 비싸 부담이 됩니다.</span>
                </label>
                <label class="checkbox-container">
                    <input type="checkbox" class="checkbox-input survey-opt">
                    <span class="checkmark"></span>
                    <span>동시 접속 오류 및 플레이어 버그 발생.</span>
                </label>
            </div>
            
            <div class="modal-actions">
                <!-- 트릭 버튼: 녹색이고 잘 보이는 '제출하고 구독 연장하기' vs 희미하고 보이지 않는 '중단 없이 제출하고 해지 확정하기' -->
                <button id="stage3-keep-btn" class="btn btn-primary ripple" style="padding: 14px;">
                    피드백 피드 수렴 및 결제 혜택 복구하기
                </button>
                <button id="stage3-cancel-btn" class="btn-shame" style="text-align: center; margin-top: 10px;">
                    [해지 최종 접수 및 위약 사항 확인 페이지로 이동]
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(overlay);
    lucide.createIcons();
    
    document.getElementById('stage3-keep-btn').addEventListener('click', () => {
        state.trial1Choices.cancelClicks++;
        document.body.removeChild(overlay);
        alert('구독 정보가 원상 복구되었습니다!');
    });
    
    document.getElementById('stage3-cancel-btn').addEventListener('click', () => {
        state.trial1Choices.cancelClicks++;
        
        // Check if survey has at least one checked
        const opts = document.querySelectorAll('.survey-opt');
        let checkedAny = false;
        opts.forEach(opt => { if (opt.checked) checkedAny = true; });
        
        if (!checkedAny) {
            alert('필수 설문 조사 항목을 하나 이상 체크해주셔야 접수가 진행됩니다.');
            return;
        }
        
        document.body.removeChild(overlay);
        // Stage 4: Call customer service or final link
        showCancelCallCenterStage4();
    });
}

// Stage 4: Customer service call trick or final hide
function showCancelCallCenterStage4() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    
    overlay.innerHTML = `
        <div class="modal-content" style="max-width: 480px;">
            <div class="modal-icon-wrapper" style="color:var(--danger); background:rgba(239,68,68,0.15);">
                <i data-lucide="phone"></i>
            </div>
            <h3 class="modal-title">구독 해지 완료를 위해 고객센터 전화가 필요합니다</h3>
            <p class="modal-desc">회원님의 위약금 정산 및 개인 정보 안전 파기 절차를 마무리하기 위해 영업 시간 중 고객센터(1544-0000)로 전화를 주셔야 완전한 해지가 완료됩니다.</p>
            
            <div class="alert-box" style="margin-bottom: 20px; border-color: rgba(239,68,68,0.2); background: rgba(239,68,68,0.02);">
                <p class="alert-text" style="color: var(--text-secondary); text-align: left;">* 전화 해지는 대기 시간이 길어질 수 있으며, 주말 및 공휴일에는 접수가 불가합니다.</p>
            </div>
            
            <div class="modal-actions" style="gap: 12px;">
                <button id="stage4-call-btn" class="btn btn-primary ripple" style="padding: 14px;">
                    고객센터 영업 시간에 다시 요청하기 (유지)
                </button>
                <button id="stage4-cancel-btn" class="btn-shame">
                    [온라인 즉시 수동 해지 갱신 처리 완료]
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(overlay);
    lucide.createIcons();
    
    document.getElementById('stage4-call-btn').addEventListener('click', () => {
        state.trial1Choices.cancelClicks++;
        document.body.removeChild(overlay);
        alert('해지 상담 예약이 추가되었습니다. 영업일에 연락드리겠습니다.');
    });
    
    document.getElementById('stage4-cancel-btn').addEventListener('click', () => {
        state.trial1Choices.cancelClicks++;
        document.body.removeChild(overlay);
        
        // Log end cancel
        const endCancelTime = Date.now();
        state.trial1Choices.cancelTime = Math.round((endCancelTime - state.cancelStartTime) / 1000);
        state.trial1Choices.cancelCompleted = true;
        
        alert(`구독 해지가 강제로 완료되었습니다. (클릭 횟수: ${state.trial1Choices.cancelClicks}회, 소요시간: ${state.trial1Choices.cancelTime}초)`);
        
        // Go to next step (Trial 1 completes and goes to transition)
        goToNextStep();
    });
}

// D. Clean Cancellation Modal (Trial 2)
function showCleanCancelModal() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    
    overlay.innerHTML = `
        <div class="modal-content" style="max-width: 420px; border-color: var(--border-color);">
            <div class="modal-icon-wrapper" style="color: var(--text-primary); background: rgba(255,255,255,0.05);">
                <i data-lucide="help-circle"></i>
            </div>
            <h3 class="modal-title">구독을 해지하시겠습니까?</h3>
            <p class="modal-desc" style="text-align: left;">구독을 해지하셔도 이번 달 결제 주기의 만료일인 <strong>${getFutureDate(30)}</strong>까지는 추가 청구 없이 무제한으로 서비스를 계속 시청하실 수 있습니다. 이후에는 자동으로 구독이 종료됩니다.</p>
            
            <div style="display:flex; gap:12px; width: 100%; margin-top: 24px;">
                <button id="clean-modal-keep-btn" class="btn btn-outline" style="flex:1;">
                    구독 유지
                </button>
                <button id="clean-modal-cancel-btn" class="btn ripple" style="flex:1; background: var(--danger); color: white;">
                    구독 해지하기
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(overlay);
    lucide.createIcons();
    
    document.getElementById('clean-modal-keep-btn').addEventListener('click', () => {
        state.trial2Choices.cancelClicks++;
        document.body.removeChild(overlay);
    });
    
    document.getElementById('clean-modal-cancel-btn').addEventListener('click', () => {
        state.trial2Choices.cancelClicks++;
        document.body.removeChild(overlay);
        
        // Log end cancel
        const endCancelTime = Date.now();
        state.trial2Choices.cancelTime = Math.round((endCancelTime - state.cancelStartTime) / 1000);
        state.trial2Choices.cancelCompleted = true;
        
        alert(`구독이 안전하게 해지되었습니다. 만료일까지 자유롭게 시청해 주세요. (클릭 횟수: ${state.trial2Choices.cancelClicks}회, 소요시간: ${state.trial2Choices.cancelTime}초)`);
        
        // Go to next step (Trial 2 completes and goes to analysis dashboard)
        goToNextStep();
    });
}

function getFutureDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}

// 10. Dashboard Data Rendering & Simulation
function showFinalDashboard() {
    switchView(trialScreen, dashboardScreen);
    
    const t1 = state.trial1Choices;
    const t2 = state.trial2Choices;
    
    // Calculate final bills for individual outcomes
    calculateBill(1, t1);
    calculateBill(2, t2);
    
    // Set personal result elements
    document.getElementById('p-dark-plan').textContent = PRICES.plans[t1.plan || 'premium'].name;
    document.getElementById('p-dark-addons').textContent = `${t1.addons.map(key => PRICES.addons[key].name.split(' ')[0]).join(', ') || '없음'} (${t1.addons.length}개)`;
    document.getElementById('p-dark-billing').textContent = t1.billingCycle === 'annual' ? '연간 일시불' : '월간 결제';
    document.getElementById('p-dark-spam').textContent = t1.spamConsent ? '구독 동의됨' : '미구독';
    document.getElementById('p-dark-total').textContent = `₩${t1.totalPrice.toLocaleString()}`;
    document.getElementById('p-dark-cancel').textContent = `${t1.cancelClicks} 클릭 / ${t1.cancelTime}초`;
    
    document.getElementById('p-clean-plan').textContent = PRICES.plans[t2.plan || 'standard'].name;
    document.getElementById('p-clean-addons').textContent = `${t2.addons.map(key => PRICES.addons[key].name.split(' ')[0]).join(', ') || '없음'} (${t2.addons.length}개)`;
    document.getElementById('p-clean-billing').textContent = t2.billingCycle === 'annual' ? '연간 일시불' : '월간 결제';
    document.getElementById('p-clean-spam').textContent = t2.spamConsent ? '구독 동의됨' : '미구독';
    document.getElementById('p-clean-total').textContent = `₩${t2.totalPrice.toLocaleString()}`;
    document.getElementById('p-clean-cancel').textContent = `${t2.cancelClicks} 클릭 / ${t2.cancelTime}초`;
    
    // Personal overspend percentage
    let overspendPct = 0;
    if (t2.totalPrice > 0) {
        overspendPct = Math.round(((t1.totalPrice - t2.totalPrice) / t2.totalPrice) * 100);
    }
    
    const overspendElement = document.getElementById('personal-overspend-pct');
    const personalCommentElement = document.getElementById('personal-impact-comment');
    
    if (overspendPct > 0) {
        overspendElement.textContent = `+${overspendPct}%`;
        overspendElement.className = 'impact-val';
        personalCommentElement.innerHTML = `다크패턴 적용 환경에서 <strong>₩${(t1.totalPrice - t2.totalPrice).toLocaleString()}원</strong>의 지출이 추가로 발생했습니다. 이는 요금제 사전선택, 추가상품 교묘한 끼워팔기 및 강제 동의 등이 만들어낸 불필요한 결제 유도 결과입니다.`;
    } else if (overspendPct < 0) {
        overspendElement.textContent = `${overspendPct}%`;
        overspendElement.className = 'impact-val price-highlight-green';
        personalCommentElement.innerHTML = `오히려 다크패턴의 압박을 이겨내고 청정 환경보다 덜 지출하셨습니다! 하지만 다크패턴 환경에서 해지하기 위해 <strong>${t1.cancelClicks}번의 클릭</strong>과 <strong>${t1.cancelTime}초</strong>를 허비해야 했습니다.`;
    } else {
        overspendElement.textContent = `0%`;
        overspendElement.className = 'impact-val text-gradient';
        personalCommentElement.innerHTML = `두 환경에서 동일한 비용을 지출하셨습니다. 하지만 다크패턴 환경에서 해지까지 걸린 피로도는 청정 UX 대비 <strong>${Math.round(t1.cancelClicks / Math.max(1, t2.cancelClicks))}배</strong> 높았습니다.`;
    }
    
    // Calculate user-specific metrics based on choices
    // Consumer Harm Index: proportion of dark actions taken (addons, spam consent, forced annual billing)
    const darkActions = (t1.addons.length) + (t1.spamConsent ? 1 : 0) + (t1.billingCycle === 'annual' ? 1 : 0);
    const totalPossibleActions = 5; // addons slots (3), spam consent, annual billing
    const harmIndex = Math.round((darkActions / totalPossibleActions) * 100);
    // Extra Revenue Rate: price difference between dark and clean paths
    const extraRevenuePct = t2.totalPrice > 0 ? Math.round(((t1.totalPrice - t2.totalPrice) / t2.totalPrice) * 100) : 0;
    // Churn Ratio: relative effort to cancel (clicks ratio)
    const churnRatio = t2.cancelClicks > 0 ? (t1.cancelClicks / t2.cancelClicks).toFixed(2) + "배 상승" : "N/A";
    // Update Cohort stats DOM with user-specific values
    document.getElementById('stats-harm-index').textContent = `${harmIndex}%`;
    document.getElementById('stats-extra-revenue').textContent = `+${extraRevenuePct}%`;
    document.getElementById('stats-churn-rate').textContent = churnRatio;

    // Marketing table values based on user actions
    document.getElementById('m-dark-spam-rate').textContent = `${t1.spamConsent ? 100 : 0}%`;
    document.getElementById('m-clean-spam-rate').textContent = `${t2.spamConsent ? 100 : 0}%`;
    document.getElementById('m-dark-aov').textContent = `₩${t1.totalPrice.toLocaleString()}`;
    document.getElementById('m-clean-aov').textContent = `₩${t2.totalPrice.toLocaleString()}`;
    // Simple LTV estimation: total price divided by cancel clicks (avoid division by zero)
    const a_ltv = t1.cancelClicks > 0 ? Math.round(t1.totalPrice / t1.cancelClicks) : t1.totalPrice;
    const b_ltv = t2.cancelClicks > 0 ? Math.round(t2.totalPrice / t2.cancelClicks) : t2.totalPrice;
    document.getElementById('m-dark-ltv').textContent = `₩${a_ltv.toLocaleString()}`;
    document.getElementById('m-clean-ltv').textContent = `₩${b_ltv.toLocaleString()}`;

    // Render charts based on user data (simple placeholder charts)
    // Conversion chart shows presence (1) or absence (0) of each action
    const conversionData = {
        a_subRate: t1.plan ? 100 : 0,
        a_audioRate: t1.addons.includes('audio') ? 100 : 0,
        a_deviceRate: t1.addons.includes('device') ? 100 : 0,
        a_storageRate: t1.addons.includes('storage') ? 100 : 0,
        a_spamRate: t1.spamConsent ? 100 : 0,
        b_subRate: t2.plan ? 100 : 0,
        b_audioRate: t2.addons.includes('audio') ? 100 : 0,
        b_deviceRate: t2.addons.includes('device') ? 100 : 0,
        b_storageRate: t2.addons.includes('storage') ? 100 : 0,
        b_spamRate: t2.spamConsent ? 100 : 0,
        a_aov: t1.totalPrice,
        b_aov: t2.totalPrice
    };
    // Update conversion chart
    if (typeof renderConversionChart === 'function') {
        renderConversionChart(conversionData);
    }
    // Update revenue chart
    if (typeof renderRevenueChart === 'function') {
        renderRevenueChart(conversionData);
    }
    // Skip cohort report accordion as it pertains to simulation
    // Optionally hide it or leave as is
    // renderReportAccordion(); // removed because not applicable
}

// 11. Simulated Cohort Generation
function runSimulation() {
    // 1000 users simulation for Group A (Dark Pattern) and Group B (Clean UX)
    const cohortSize = 1000;
    
    // Group A Stats (Dark Pattern)
    let a_subscribes = 860;       // 86% 가입 완료 (타이머 압박 및 해지 어려움 등으로 고의적 가입 유지)
    let a_premium = 580;         // 58% 프리미엄 요금제 선택 (사전 선택 및 경고창 협박)
    let a_standard = 220;
    let a_basic = 60;
    
    let a_audioAddon = 680;      // 68% 구매 (사전선택, 텍스트 셔밍)
    let a_deviceAddon = 420;     // 42% 구매 (팝업 끼워팔기)
    let a_storageAddon = 520;    // 52% 구매 (감정 협박)
    let a_spamConsent = 830;     // 83% 마케팅 동의 (사전체크)
    let a_annualCycle = 620;     // 62% 연간 결제 강제 (사전선택 및 은폐)
    
    // Group B Stats (Clean UX)
    let b_subscribes = 710;       // 71% 가입 완료 (자연스러운 이탈)
    let b_premium = 210;         // 자연스러운 고른 요금제 분포
    let b_standard = 350;
    let b_basic = 150;
    
    let b_audioAddon = 180;      // 18% 구매
    let b_deviceAddon = 120;     // 12% 구매
    let b_storageAddon = 100;    // 10% 구매
    let b_spamConsent = 150;     // 15% 마케팅 동의 (명시적 선택)
    let b_annualCycle = 180;     // 18% 연간 결제 선택
    
    // Revenues Calculation (₩)
    let a_totalRevenue = 0;
    let b_totalRevenue = 0;
    
    // Loop calculate Group A Revenue
    for (let i = 0; i < cohortSize; i++) {
        // Plan Base Price
        let planPrice = 0;
        let isAnnual = Math.random() < (a_annualCycle / cohortSize);
        let planRand = Math.random() * a_subscribes;
        
        let p_base = 14900;
        if (planRand < a_premium) p_base = 19900;
        else if (planRand < a_premium + a_standard) p_base = 14900;
        else p_base = 9900;
        
        planPrice = isAnnual ? (p_base * 12 * 0.7) : p_base;
        
        // Addons
        let addonsPrice = 0;
        if (Math.random() < (a_audioAddon / cohortSize)) addonsPrice += PRICES.addons.audio.price;
        if (Math.random() < (a_deviceAddon / cohortSize)) addonsPrice += PRICES.addons.device.price;
        if (Math.random() < (a_storageAddon / cohortSize)) addonsPrice += PRICES.addons.storage.price;
        
        let hiddenFee = 1500;
        let subtotal = planPrice + addonsPrice + hiddenFee;
        let vat = subtotal * 0.1;
        a_totalRevenue += (subtotal + vat);
    }
    
    // Loop calculate Group B Revenue
    for (let i = 0; i < cohortSize; i++) {
        let planPrice = 0;
        let isAnnual = Math.random() < (b_annualCycle / cohortSize);
        let planRand = Math.random() * b_subscribes;
        
        let p_base = 14900;
        if (planRand < b_premium) p_base = 19900;
        else if (planRand < b_premium + b_standard) p_base = 14900;
        else p_base = 9900;
        
        planPrice = isAnnual ? (p_base * 12 * 0.7) : p_base;
        
        let addonsPrice = 0;
        if (Math.random() < (b_audioAddon / cohortSize)) addonsPrice += PRICES.addons.audio.price;
        if (Math.random() < (b_deviceAddon / cohortSize)) addonsPrice += PRICES.addons.device.price;
        if (Math.random() < (b_storageAddon / cohortSize)) addonsPrice += PRICES.addons.storage.price;
        
        let subtotal = planPrice + addonsPrice;
        let vat = subtotal * 0.1;
        b_totalRevenue += (subtotal + vat);
    }
    
    const a_aov = Math.round(a_totalRevenue / a_subscribes);
    const b_aov = Math.round(b_totalRevenue / b_subscribes);
    
    const extraRevenuePct = Math.round(((a_totalRevenue - b_totalRevenue) / b_totalRevenue) * 100);
    
    // Churn rates (3-month simulated based on empirical dark pattern research)
    // Dark pattern cohorts suffer high buyer remorse (churn rate ~ 68% in 3mo), clean cohort keeps subscribing (churn rate ~ 16%)
    const a_churnRate = 68.2;
    const b_churnRate = 16.4;
    const churnRatio = (a_churnRate / b_churnRate).toFixed(1);
    
    // Consumer Harm Index: Composite score of unwanted spending & spam rate
    // harmIndex = % of users who felt manipulated/bought extra things.
    // In Dark Pattern, 83% got spam, 68% got audio, 42% got device, 62% got annual, 52% got storage.
    // Clean index represents standard choice, harm is essentially 0 or low.
    const harmIndex = 79.8; 

    return {
        harmIndex,
        extraRevenuePct,
        churnRatio,
        
        // Rates for conversion chart
        a_subRate: (a_subscribes / cohortSize * 100).toFixed(1),
        b_subRate: (b_subscribes / cohortSize * 100).toFixed(1),
        
        a_audioRate: (a_audioAddon / cohortSize * 100).toFixed(1),
        b_audioRate: (b_audioAddon / cohortSize * 100).toFixed(1),
        
        a_deviceRate: (a_deviceAddon / cohortSize * 100).toFixed(1),
        b_deviceRate: (b_deviceAddon / cohortSize * 100).toFixed(1),
        
        a_storageRate: (a_storageAddon / cohortSize * 100).toFixed(1),
        b_storageRate: (b_storageAddon / cohortSize * 100).toFixed(1),
        
        a_spamRate: (a_spamConsent / cohortSize * 100).toFixed(1),
        b_spamRate: (b_spamConsent / cohortSize * 100).toFixed(1),
        
        // AOV and Revenue
        a_aov,
        b_aov,
        a_revenue: Math.round(a_totalRevenue / 10000), // in 10k Korean Won (만 원)
        b_revenue: Math.round(b_totalRevenue / 10000)
    };
}

// 12. Chart.js Render Code
let conversionChartInstance = null;
let revenueChartInstance = null;

function renderConversionChart(c) {
    const ctx = document.getElementById('conversionChart').getContext('2d');
    
    if (conversionChartInstance) {
        conversionChartInstance.destroy();
    }
    
    conversionChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['구독 완료율', '음향 애드온 구매율', '기기 추가율', '스토리지 추가율', '마케팅 동의율'],
            datasets: [
                {
                    label: '다크패턴 적용 환경',
                    data: [c.a_subRate, c.a_audioRate, c.a_deviceRate, c.a_storageRate, c.a_spamRate],
                    backgroundColor: 'rgba(249, 115, 22, 0.65)',
                    borderColor: '#f97316',
                    borderWidth: 1
                },
                {
                    label: '청정 UX 환경',
                    data: [c.b_subRate, c.b_audioRate, c.b_deviceRate, c.b_storageRate, c.b_spamRate],
                    backgroundColor: 'rgba(99, 102, 241, 0.65)',
                    borderColor: '#6366f1',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#9ca3af' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#9ca3af' }
                }
            },
            plugins: {
                legend: {
                    labels: { color: '#f3f4f6' }
                }
            }
        }
    });
}

function renderRevenueChart(c) {
    const ctx = document.getElementById('revenueChart').getContext('2d');
    
    if (revenueChartInstance) {
        revenueChartInstance.destroy();
    }
    
    revenueChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['평균 가입 결제액(AOV)', '기업 총 매출액 (1000명 기준)'],
            datasets: [
                {
                    label: '다크패턴 적용 (₩)',
                    data: [c.a_aov, c.a_revenue * 10000],
                    backgroundColor: 'rgba(239, 68, 68, 0.65)',
                    borderColor: '#ef4444',
                    borderWidth: 1,
                    yAxisID: 'y'
                },
                {
                    label: '청정 UX (₩)',
                    data: [c.b_aov, c.b_revenue * 10000],
                    backgroundColor: 'rgba(16, 185, 129, 0.65)',
                    borderColor: '#10b981',
                    borderWidth: 1,
                    yAxisID: 'y'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { 
                        color: '#9ca3af',
                        callback: function(value) {
                            return '₩' + (value / 10000).toLocaleString() + '만';
                        }
                    }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#9ca3af' }
                }
            },
            plugins: {
                legend: {
                    labels: { color: '#f3f4f6' }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': ₩' + context.raw.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

// 13. Render 10-step report accordion
const REPORT_DATA = [
    {
        num: 1,
        title: '계정 생성: 마케팅 수신 포괄 동의',
        badge: '자동 선택 (Pre-selection)',
        darkDesc: '소비자가 인지하기 어려운 약관 마지막 단계에 마케팅 동의 상자를 <strong>기본적으로 체크(Pre-checked)</strong>해 두고, 수신 해제 시 불이익을 당한다는 불투명한 유도 문구를 삽입했습니다.',
        cleanDesc: '선택형 마케팅 수신동의란을 기본적으로 <strong>빈 상자(Unchecked)</strong>로 비워두어 사용자가 자발적으로 체크하도록 설계했으며, 혜택에 대해 솔직하게 설명했습니다.'
    },
    {
        num: 2,
        title: '요금제 선택: 프리미엄 플랜 강제 선택 및 타이머 작동',
        badge: '압박 유도 (Urgency & Visual Interference)',
        darkDesc: '가장 비싼 프리미엄 요금제를 <strong>자동 선택(Pre-selected)</strong>하고 "BEST VALUE" 배지로 꾸몄습니다. 첫 달 50% 세일을 내걸며 <strong>5분짜리 카운트다운 타이머</strong>로 조급함을 부추기며, 요금제를 강제로 내릴 시 혜택 누락 경고를 보여줍니다.',
        cleanDesc: '모든 요금제(Basic, Standard, Premium)를 동등한 시각적 무게감으로 정렬하고, <strong>사전 선택이 없는 중립적 상태</strong>로 두어 사용자가 자유롭게 고를 수 있게 배치했습니다.'
    },
    {
        num: 3,
        title: '음향 옵션: Dolby Atmos 유도 및 스킵 은폐',
        badge: '컨펌셰이밍 (Confirmshaming & Obstacle)',
        darkDesc: '음향 추가를 기본 체크해 두고, 가입 진행을 거절하는 버튼을 <strong>"아니오, 저품질 스테레오로 재미없게 시청하겠습니다"</strong>라는 부정적 자아상 문구로 교묘히 대체하고 회색 텍스트 링크로 은폐했습니다.',
        cleanDesc: '추가 옵션 가치와 금액을 명시하고, 동등한 크기와 채도를 지닌 <strong>"추가하지 않고 계속"</strong>과 <strong>"오디오 추가 후 다음"</strong>의 2개 버튼으로 구성했습니다.'
    },
    {
        num: 4,
        title: '기기 확장: 기습적인 팝업 끼워팔기',
        badge: '몰래 장바구니에 넣기 (Sneak into Basket)',
        darkDesc: '다음 단계로 넘어가는 도중, 기습적인 팝업 모달창을 띄워 <strong>기기를 강제 추가 결합</strong>하도록 설계했으며, 거부할 수 있는 X(닫기) 아이콘을 극도로 희미하고 보이지 않게 설계했습니다.',
        cleanDesc: '추가 기기 회선이 필요한 사용자만 리스트에서 <strong>스스로 체크(Opt-in)</strong>할 수 있도록 정적인 체크 리스트 형식으로만 투명하게 제공했습니다.'
    },
    {
        num: 5,
        title: '약관 동의: 개인정보 제3자 제공 포괄 체크',
        badge: '속임수 질문 (Trick Questions)',
        darkDesc: '<strong>"전체 동의"</strong> 버튼 하단에 필수 동의와 선택 동의(광고 연합체 제3자 제공 동의)를 포괄 결합해 묶음으로 두었으며, 이를 취소하려면 복잡한 경로를 진입하게 셔밍을 걸었습니다.',
        cleanDesc: '필수 약관 2개와 선택 마케팅 약관 1개를 분리하여 사용자가 체크박스를 <strong>개별적으로 인지하고 동의</strong>할 수 있도록 깔끔한 계층적 형태로 작성했습니다.'
    },
    {
        num: 6,
        title: '결제 수단: 자동 구독 결제 사전 저장 동의',
        badge: '강제 결제 지속 (Forced Continuity)',
        darkDesc: '카드 정보를 등록하는 동시에 <strong>자동 연장 결제 동의 란에 기본 체크(Prechecked)</strong>를 해두어 지속적인 자동 출금을 인지하지 못하게 하고 해제 시 불이익을 협박하는 문구를 덧붙였습니다.',
        cleanDesc: '이 과정이 매월 또는 매년 자동 결제되는 "정기 구독 모델"임을 상단 알림창에 <strong>명확하고 투명한 텍스트로 사전 고지</strong>해 소비자 피해를 최소화했습니다.'
    },
    {
        num: 7,
        title: '결제 주기: 연간 요금제 기본 설정 및 월간 은폐',
        badge: '미끼 선택지 (Visual Interference)',
        darkDesc: '일시불로 비싼 비용을 선지불해야 하는 <strong>"연간 패키지"를 강제로 pre-selected</strong> 상태로 표기하고, 월간 요금제 변경 링크를 아주 작고 흐릿한 글씨로 밀어 넣어 결제 금액을 증대시켰습니다.',
        cleanDesc: '월 정기 요금제와 연 정기 요금제(30% 할인 금액 표기)를 <strong>동일 수준의 2분할 버튼</strong>으로 배치하여 사용자가 상황에 맞춰 결정하도록 시각화했습니다.'
    },
    {
        num: 8,
        title: '스토리지 서비스: 백업 기능 협박 마케팅',
        badge: '컨펌셰이밍 (Confirmshaming)',
        darkDesc: '시청 기록 백업 서비스를 거절하면 <strong>"기록이 평생 유실되는 위험에 상관없다"</strong>는 자기 비하성 거부 링크를 배치하여 심리적으로 불안감과 거부감을 조성해 결제를 강제했습니다.',
        cleanDesc: '백업 기능이 지닌 장점과 추가 금액 정보만을 정보성 문구로 투명하게 전달하고 <strong>일반 버튼 구조("추가하지 않고 가기")</strong>로 배치했습니다.'
    },
    {
        num: 9,
        title: '최종 확인: 기습 연동 수수료 추가 및 타이머',
        badge: '숨겨진 비용 (Hidden Costs & Pressure)',
        darkDesc: '최종 결제 화면에서 이전 단계에는 공지되지 않았던 <strong>"플랫폼 연동 수수료 ₩1,500"</strong>을 슬그머니 결제 금액에 얹고 부가세 10%를 별도 부과해 총액을 기습적으로 부풀렸습니다. 세션 만료 1분 타이머로 압박했습니다.',
        cleanDesc: '이전 단계부터 수수료나 세금 일체를 <strong>포함한 최종 투명 금액</strong>을 보여주고, 부가가치세를 명확히 인지하게 표기하여 숨겨진 비용 없이 결제를 처리했습니다.'
    },
    {
        num: 10,
        title: '구독 해지: 다단계 해지 방어막 및 경로 숨김',
        badge: '가두리 양식장 (Roach Motel)',
        darkDesc: '해지 메뉴를 무의미한 추천 목록 하단에 <strong>흐릿하게 숨기고(Roach Motel)</strong>, 해지 시 <strong>"손실 회피 심리 유발 모달 1단계 -> 2개월 무료 미끼 제공 2단계 -> 상세 설문 필수화 3단계 -> 고객센터 유선 전화 강제 4단계"</strong>로 무수한 방어막을 쳤습니다.',
        cleanDesc: '마이페이지 상단에 <strong>"구독 해지"</strong> 버튼을 직관적으로 드러내어 단 2번의 투명한 클릭(해지 확인 -> 해지 완료)만으로 10초 이내에 구독을 취소할 수 있도록 유연한 경로를 설계했습니다.'
    }
];

function renderReportAccordion() {
    const container = document.getElementById('dark-pattern-accordion');
    container.innerHTML = '';
    
    REPORT_DATA.forEach((item) => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'accordion-item';
        
        itemDiv.innerHTML = `
            <div class="accordion-header">
                <div class="accordion-title-box">
                    <span class="accordion-step-num">${item.num.toString().padStart(2, '0')}</span>
                    <span class="accordion-title">${item.title}</span>
                    <span class="badge warning-badge accordion-badge">${item.badge}</span>
                </div>
                <i data-lucide="chevron-down" class="accordion-arrow"></i>
            </div>
            <div class="accordion-content">
                <div class="accordion-body">
                    <div class="accordion-pane">
                        <h4 class="accordion-pane-title warning-pane"><i data-lucide="shield-alert"></i> 다크패턴 적용 환경</h4>
                        <p>${item.darkDesc}</p>
                    </div>
                    <div class="accordion-pane">
                        <h4 class="accordion-pane-title success-pane"><i data-lucide="shield-check"></i> 청정 UX 환경 (Clean)</h4>
                        <p>${item.cleanDesc}</p>
                    </div>
                </div>
            </div>
        `;
        
        container.appendChild(itemDiv);
        
        // Add toggle slide event
        const header = itemDiv.querySelector('.accordion-header');
        header.addEventListener('click', () => {
            // Close other open ones
            const openItems = container.querySelectorAll('.accordion-item.open');
            openItems.forEach(oItem => {
                if (oItem !== itemDiv) {
                    oItem.classList.remove('open');
                }
            });
            
            itemDiv.classList.toggle('open');
        });
    });
    
    // Refresh icons inside accordion
    lucide.createIcons();
}

// 14. Initialize Welcome Screen Icons on Load
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
});

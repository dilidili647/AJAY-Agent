const API_URL = 'https://qfmyvgowvhzjpgormpyf.supabase.co/rest/v1/leads';
const SUPABASE_KEY = 'sb_publishable_YHwXVJZyaFYJfx2pW7WCEg_EX4WlVc5';
const TELEGRAM_GROUPS = [
    'https://t.me/+uiDFOezaLk0wNTA0'
];
let targetTgLink = '';
let isSubmitting = false;

// 请求头
function getBaseHeaders() {
    return {
        "apikey": SUPABASE_KEY,
        "Authorization": `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        "Prefer": "return=representation"
    }
}

// 手机号查重
async function findUserByPhone(phone) {
    try {
        const res = await fetch(`${API_URL}?phone=eq.${phone}`, {
            headers: getBaseHeaders(),
            cache: "no-cache"
        })
        if (!res.ok) return [];
        return await res.json();
    } catch (err) {
        console.error(err);
        return [];
    }
}

// 解除按钮禁用
function unlockBtn() {
    isSubmitting = false;
    document.getElementById('submitBtn').disabled = false;
}

// 弹出提示弹窗
function showModal(title, desc) {
    document.getElementById('modalTitle').innerText = title;
    document.getElementById('modalDesc').innerText = desc;
    document.getElementById('successModal').style.display = 'flex';
}

// 跳转TG群组按钮
document.getElementById('goToTgBtn').addEventListener('click', () => {
    window.open(targetTgLink, '_blank');
    document.getElementById('successModal').style.display = 'none';
})

// 表单提交核心逻辑（完全不变）
async function submitData() {
    if (isSubmitting) return;
    const name = document.getElementById('username').value.trim();
    const phone = document.getElementById('userphone').value.trim();
    const email = document.getElementById('useremail').value.trim();
    const phoneErr = document.getElementById('phoneError');
    const emailErr = document.getElementById('emailError');
    phoneErr.innerText = '';
    emailErr.innerText = '';

    let pass = true;
    if (!name || !phone || !email) {
        phoneErr.innerText = "Please fill in all fields";
        pass = false;
    }
    if (!/^\d{10}$/.test(phone)) {
        phoneErr.innerText = "Please enter valid 10 digit phone number";
        pass = false;
    }
    if (!/^.+@.+\..+$/.test(email)) {
        emailErr.innerText = "Please enter valid email address";
        pass = false;
    }
    if (!pass) return;

    isSubmitting = true;
    document.getElementById('submitBtn').disabled = true;

    // 查重
    const existList = await findUserByPhone(phone);
    if (existList.length > 0) {
        targetTgLink = existList[0].tg_group_url;
        showModal("You Have Submitted Before", "Your original group link has been saved, click button to join group and view full campaign info.");
        unlockBtn();
        return;
    }

    // 随机分配群组
    const randomIdx = Math.floor(Math.random() * TELEGRAM_GROUPS.length);
    targetTgLink = TELEGRAM_GROUPS[randomIdx];

    try {
        const res = await fetch(API_URL, {
            method: "POST",
            headers: getBaseHeaders(),
            body: JSON.stringify({
                name: name,
                phone: phone,
                email: email,
                tg_group_url: targetTgLink
            })
        })
        if (!res.ok) throw new Error("Submit failed");
        showModal("✅ Submission Successful", "Your info has been submitted, click below button to join telegram group and get full campaign details.");
    } catch (err) {
        phoneErr.innerText = "Network error, please try again later";
        console.error(err);
    }
    unlockBtn();
}

// 滚动到表单
function scrollToForm() {
    document.getElementById("form").scrollIntoView({ behavior: "smooth" });
}

// 元素入场淡入动画
function initAppleScrollAnim() {
    const animElements = document.querySelectorAll('.title, .card, .form-card');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !entry.target.classList.contains('in-view')) {
                entry.target.classList.add('in-view');
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.15,
        rootMargin: '0px 0px -60px 0px'
    });
    animElements.forEach(el => observer.observe(el));
}

// 全局视差滚动：Hero缩放+文字上飘；卡片/标题上浮淡出，表单无效果
function initGlobalParallax() {
    const heroBox = document.querySelector('.hero-box');
    const heroText = document.querySelector('.hero-text');
    const parallaxItems = document.querySelectorAll('.title, .card');

    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY;
        // Hero视差
        if (heroBox) {
            const heroHeight = heroBox.offsetHeight;
            const progress = Math.min(scrollY / heroHeight, 1);
            heroBox.style.transform = `scale(${1 - progress * 0.08})`;
            if (heroText) {
                heroText.style.opacity = 1 - progress * 1.1;
                heroText.style.transform = `translateX(-50%) translateY(${progress * -80}px)`;
            }
        }
        // 卡片、标题视差
        parallaxItems.forEach(item => {
            const rect = item.getBoundingClientRect();
            const winH = window.innerHeight;
            const inViewRange = rect.top < winH && rect.top > -rect.height * 0.6;
            if (inViewRange) {
                const progress = (winH - rect.top) / (winH + rect.height * 0.6);
                const moveY = progress * -45;
                const opacityVal = 1 - progress * 0.95;
                item.style.opacity = opacityVal;
                item.style.transform = `translateY(${moveY}px)`;
            } else {
                item.style.opacity = '';
                item.style.transform = '';
            }
        });
    });
}

// 图片加载兜底，解决网络卡顿空白
function initImgFallback() {
    const bannerImg = document.querySelector('.hero-img');
    const heroWrap = document.querySelector('.hero-box');
    if (!bannerImg || !heroWrap) return;
    bannerImg.onload = () => bannerImg.classList.add('loaded');
    bannerImg.onerror = () => heroWrap.style.background = 'linear-gradient(135deg, #e8e8ed, #f5f5f7)';
    setTimeout(() => {
        if (!bannerImg.classList.contains('loaded')) {
            heroWrap.style.background = 'linear-gradient(135deg, #e8e8ed, #f5f5f7)';
        }
    }, 3000);
}

// 页面加载完成统一初始化
window.addEventListener('DOMContentLoaded', () => {
    initAppleScrollAnim();
    initGlobalParallax();
    initImgFallback();
});
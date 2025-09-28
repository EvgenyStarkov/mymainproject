const registerSubmit = document.querySelector('.register__submit');

const accauntBtn = document.getElementById('accauntBtn');
const register = document.querySelector('.register');
const registerCloseBtn = document.querySelector('.register__close');
const login = document.querySelector('.login');
const loginCloseBtn = document.querySelector('.login__close');
const registerOpenBtn = document.querySelector('.login__register-link');
const accauntChangeBtn = document.querySelector('.accaunt__info-btn');
const rePasswordBtn = document.getElementById('rePassword');
const rePassword = document.querySelector('.register.password');
const rePasswordClose = document.getElementById('closePassword');
console.log(rePasswordClose)

if (accauntBtn) {
    accauntBtn.addEventListener('click', () => {
        document.body.style.overflow = 'hidden';
        login.style.display = 'block';
    });
}

if (accauntChangeBtn) {
    accauntChangeBtn.addEventListener('click', () => {
        document.body.style.overflow = 'hidden';
        register.style.display = 'block';
    });
}
;

if (rePasswordBtn) {
    console.log('eee')
    rePasswordBtn.addEventListener('click', () => {
        document.body.style.overflow = 'hidden';
        rePassword.style.display = 'block';
    });

rePasswordClose.addEventListener('click', () => {
        document.body.style.overflow = 'scroll';
        rePassword.style.display = 'none'
    });
}
;


registerCloseBtn.addEventListener('click', () => {
    document.body.style.overflow = 'scroll';
    register.style.display = 'none'
});

loginCloseBtn.addEventListener('click', () => {
    document.body.style.overflow = 'scroll';
    login.style.display = 'none'
})

registerOpenBtn.addEventListener('click', () => {
    login.style.display = 'none'
    register.style.display = 'block'
})






const policyRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{10,}$/;

export function validatePasswordPolicy(password: string): boolean {
  return policyRegex.test(password);
}

export const passwordPolicyMessage = 'رمز عبور باید حداقل ۱۰ کاراکتر و شامل حروف بزرگ، حروف کوچک، عدد و نویسه خاص باشد.';

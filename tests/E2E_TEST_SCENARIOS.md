# E2E Test Scenarios for Authentication Feature

## User Story
**As an Employee**, I want to register and log in to the system using secure credentials, so that I can submit my own expenses/invoices.

---

## Test Scenarios

### 1. User Registration Flow

#### Scenario 1.1: Successful Registration
**Given** I am on the registration page
**When** I enter valid name, email, and password
**And** I click the "Register" button
**Then** I should be automatically logged in
**And** I should be redirected to the dashboard
**And** My user data should be saved in localStorage

**Test Data:**
- Name: John Doe
- Email: john.doe@example.com
- Password: password123

**Expected Results:**
- User is created in `localStorage.users`
- User is auto-logged in (`localStorage.currentUser` is set)
- Dashboard displays "Welcome, John Doe!"
- URL changes to `/dashboard`

---

#### Scenario 1.2: Registration with Duplicate Email
**Given** A user with email "john.doe@example.com" already exists
**When** I try to register with the same email
**Then** I should see an error message "User with this email already exists"
**And** I should remain on the registration page
**And** No new user should be created

**Test Data:**
- Existing User: john.doe@example.com
- New Attempt: john.doe@example.com (same email)

**Expected Results:**
- Error message is displayed
- Users array length remains unchanged
- User is not logged in
- URL remains `/register`

---

#### Scenario 1.3: Registration with Empty Fields
**Given** I am on the registration page
**When** I try to submit the form with empty fields
**Then** The browser should show validation errors
**And** The form should not be submitted

**Test Data:**
- Name: (empty)
- Email: (empty)
- Password: (empty)

**Expected Results:**
- HTML5 validation prevents form submission
- No network requests are made
- User remains on registration page

---

### 2. User Login Flow

#### Scenario 2.1: Successful Login
**Given** A user exists with email "john@example.com" and password "password123"
**When** I enter the correct email and password
**And** I click the "Login" button
**Then** I should be logged in
**And** I should be redirected to the dashboard

**Test Data:**
- Email: john@example.com
- Password: password123

**Expected Results:**
- `localStorage.currentUser` is set
- Dashboard displays user information
- URL changes to `/dashboard`

---

#### Scenario 2.2: Login with Incorrect Password
**Given** A user exists with email "john@example.com"
**When** I enter the correct email but wrong password
**Then** I should see an error message "Invalid email or password"
**And** I should remain on the login page

**Test Data:**
- Email: john@example.com
- Password: wrongpassword

**Expected Results:**
- Error message is displayed
- User is not logged in
- `localStorage.currentUser` is not set
- URL remains `/login`

---

#### Scenario 2.3: Login with Non-existent User
**Given** No user exists with email "nonexistent@example.com"
**When** I try to login with this email
**Then** I should see an error message "Invalid email or password"
**And** I should remain on the login page

**Test Data:**
- Email: nonexistent@example.com
- Password: anypassword

**Expected Results:**
- Error message is displayed
- User is not logged in
- URL remains `/login`

---

#### Scenario 2.4: Login Persistence After Page Refresh
**Given** I am logged in as "john@example.com"
**When** I refresh the page
**Then** I should still be logged in
**And** I should remain on the dashboard

**Expected Results:**
- `localStorage.currentUser` persists
- AuthContext reads from localStorage on mount
- User sees dashboard without re-login

---

### 3. User Logout Flow

#### Scenario 3.1: Successful Logout
**Given** I am logged in and on the dashboard
**When** I click the "Logout" button
**Then** I should be logged out
**And** I should be redirected to the login page
**And** My session data should be cleared

**Expected Results:**
- `localStorage.currentUser` is removed
- AuthContext user state is null
- URL changes to `/login`
- Cannot access dashboard without re-login

---

### 4. Protected Route Access

#### Scenario 4.1: Accessing Dashboard Without Login
**Given** I am not logged in
**When** I try to access `/dashboard` directly via URL
**Then** I should be redirected to `/login`

**Expected Results:**
- PrivateRoute component redirects to `/login`
- Dashboard content is not rendered
- URL changes to `/login`

---

#### Scenario 4.2: Accessing Dashboard After Login
**Given** I am logged in as "john@example.com"
**When** I navigate to `/dashboard`
**Then** I should see the dashboard content
**And** I should see my user information

**Expected Results:**
- Dashboard renders successfully
- Displays "Welcome, John Doe!"
- Shows user email
- Logout button is visible

---

#### Scenario 4.3: Accessing Dashboard After Logout
**Given** I was previously logged in
**And** I logged out
**When** I try to access `/dashboard` again
**Then** I should be redirected to `/login`

**Expected Results:**
- PrivateRoute detects no authentication
- Redirects to login page
- Dashboard is not accessible

---

### 5. Navigation Flow

#### Scenario 5.1: Navigate from Login to Register
**Given** I am on the login page
**When** I click the "Register here" link
**Then** I should be taken to the registration page

**Expected Results:**
- URL changes to `/register`
- Registration form is displayed

---

#### Scenario 5.2: Navigate from Register to Login
**Given** I am on the registration page
**When** I click the "Login here" link
**Then** I should be taken to the login page

**Expected Results:**
- URL changes to `/login`
- Login form is displayed

---

#### Scenario 5.3: Root URL Redirect
**Given** I am not logged in
**When** I visit the root URL `/`
**Then** I should be redirected to `/login`

**Expected Results:**
- URL changes to `/login`
- Login page is displayed

---

## Manual Testing Checklist

### Registration Page
- [ ] All form fields render correctly
- [ ] Required field validation works
- [ ] Email format validation works
- [ ] Successful registration redirects to dashboard
- [ ] Duplicate email shows error
- [ ] Link to login page works
- [ ] Form clears after successful registration

### Login Page
- [ ] All form fields render correctly
- [ ] Required field validation works
- [ ] Successful login redirects to dashboard
- [ ] Invalid credentials show error
- [ ] Link to register page works
- [ ] Error messages clear on new submission

### Dashboard Page
- [ ] User name displays correctly
- [ ] User email displays correctly
- [ ] Logout button works
- [ ] Cannot access without authentication
- [ ] Logout redirects to login page

### Session Persistence
- [ ] Login persists after page refresh
- [ ] Logout clears session completely
- [ ] Protected routes redirect when not authenticated
- [ ] LocalStorage is updated correctly

---

## Browser Compatibility Testing

Test the above scenarios in:
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)

---

## Security Testing

- [ ] Passwords are not stored in plain text in production
- [ ] Session data is cleared on logout
- [ ] Protected routes cannot be accessed via direct URL manipulation
- [ ] XSS prevention (input sanitization)
- [ ] CSRF protection (when backend is added)

---

## Performance Testing

- [ ] Login response time < 1 second
- [ ] Registration response time < 1 second
- [ ] Page load time < 2 seconds
- [ ] No memory leaks on repeated login/logout

---

## Accessibility Testing

- [ ] All forms are keyboard navigable
- [ ] Tab order is logical
- [ ] Form labels are properly associated
- [ ] Error messages are announced by screen readers
- [ ] Focus management works correctly

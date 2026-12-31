MultiClient — Multi-Client Service Marketplace
A web-based service marketplace that brings customers and independent service providers together on one platform. Customers can discover services, compare provider information, and make booking requests, while merchants can present and manage their service offerings.
Project status: Frontend prototype in active development. The current application uses demo data and browser storage for selected interactions. MongoDB-backed persistence, production authentication, and live payment processing are planned future stages and should not be considered available until implemented and tested.

Table of Contents
- Overview
- Objectives
- Technology Stack
- Current Features
- Planned Features
- Project Structure
- Getting Started
- Configuration
- Running the Application
- Application Routes
- Development Notes
- Security and Data
- Roadmap
- Contributing
- Author
- License
Overview
Many customers find it difficult to discover service providers, compare service details, and manage appointments across different providers. At the same time, small businesses and independent professionals need a simple way to present their services and handle customer enquiries or bookings.

MultiClient is being developed as a multi-client service marketplace to address these needs through a shared web platform. The project is intended to support different merchant accounts, service listings, customer interactions, and role-specific dashboards.
Objectives
- Provide a central place for customers to discover service providers.
- Allow merchants to present their business details and service offerings.
- Make service search and category-based discovery straightforward.
- Provide a structured booking-request workflow.
- Offer separate customer, merchant, and administrator experiences.
- Build the application with a maintainable frontend and backend architecture.
Technology Stack
Layer	Technology	Purpose
Frontend	HTML5	Page structure and semantic content
Frontend	CSS3	Layout, responsive styling, themes, and transitions
Frontend	Vanilla JavaScript	Client-side interactions and form behaviour
Backend	Node.js	JavaScript runtime
Backend	Express.js	HTTP server and API foundation
Database	MongoDB and Mongoose	Planned persistent data storage
The frontend is intentionally built without React, Angular, Vue, or other frontend frameworks.
Current Features
The following areas have been part of the frontend prototype and should be tested in the current checkout before being described as production-ready:
- Homepage with service discovery content and search interface.
- Service listing and category-oriented browsing interface.
- Login and registration interfaces for different user roles.
- Customer and merchant dashboard interfaces.
- Booking-related screens and demo interactions.
- Responsive styling for common screen sizes.
- Light and dark theme design.
- Express server for serving the frontend from the public directory.
- Demo profile and application state stored in the browser where implemented.
Note: A visible screen or demo interaction does not necessarily mean that a feature is connected to a secure backend. Check the implementation and test each workflow before relying on it.
Planned Features
- MongoDB data models for users, merchants, services, categories, bookings, and reviews.
- Secure server-side authentication and role-based authorization.
- Merchant service creation, editing, and management.
- Persistent customer booking history and merchant booking management.
- Review and rating workflows.
- Admin tools for managing users, merchants, services, and categories.
- Verified payment-gateway integration in test mode before any production payment release.
- Deployment, monitoring, and production security configuration.
Project Structure
The repository is organized around the backend application, with static frontend files served by Express.
upskillcampus/
├── README.md
├── MultiClient/                 # Optional project folder in the GitHub repository
│   └── backend/
│       ├── controllers/         # Backend controllers (as implemented)
│       ├── models/              # Data models (as implemented)
│       ├── routers/             # Express routes (as implemented)
│       ├── public/              # Static frontend files
│       │   ├── assets/          # Images and other assets
│       │   ├── css/             # Stylesheets
│       │   ├── js/              # Browser JavaScript
│       │   ├── index.html
│       │   ├── services.html
│       │   ├── login.html
│       │   ├── register.html
│       │   └── ...              # Other pages in the project
│       ├── .env.example         # Example configuration only
│       ├── package.json
│       ├── package-lock.json
│       └── server.js            # Main Express server
└── MultiClient_Sangram_USC_UCT.pdf  # Final internship report (when ready)
The exact folders and page filenames may change as development progresses. Keep one primary backend/server.js and avoid committing duplicate project copies.
Getting Started
Prerequisites
Install the following tools:
- Node.js (an active LTS release is recommended).
- npm (included with Node.js).
- Git.
- A code editor such as Visual Studio Code.
MongoDB is not required for the current frontend prototype. It will be required when database integration is implemented.
1. Clone the repository
Replace <your-github-username> with your GitHub username:
git clone https://github.com/<your-github-username>/upskillcampus.git
cd upskillcampus
If the project is stored inside a MultiClient folder, enter that folder before continuing:
cd MultiClient/backend
If backend is directly at the repository root, use:
cd backend
2. Install dependencies
npm install
3. Configure environment variables
Create a .env file in the backend directory. For the current local server, the basic configuration is:
PORT=5000
If the project contains an .env.example, use it as the reference. Never commit your real .env file or secrets to GitHub.
4. Start the development server
If the dev script is configured in package.json:
npm run dev
Otherwise, start the server directly:
node server.js
Open the application in your browser:
http://localhost:5000
If the server uses a different port, use the port printed in the terminal.
Configuration
Variable	Description	Example
PORT	Local Express server port	5000
MONGODB_URI	MongoDB connection string for a future database integration	Not required in the current prototype
Do not put credentials, private keys, access tokens, or production secrets in frontend files or this README.
Running the Application
1. Start the Express server from the backend directory.
2. Wait until the terminal confirms that the server is listening.
3. Visit http://localhost:5000.
4. Open the available pages using the website navigation.
5. Check the browser developer console and terminal for errors.
For frontend-only work, you can edit files in public/; restart the server only when backend code or server configuration changes. Refresh the browser to see frontend updates.
Application Routes
The following are expected page entry points where the corresponding HTML files exist:
Page	Local URL
Homepage	/
Services	/services.html
Login	/login.html
Registration	/register.html
Booking	/booking.html
Customer dashboard	/customer-dashboard.html
Merchant dashboard	/merchant-dashboard.html
Admin dashboard	/admin.html
A route is available only if its corresponding page and server handling are present in the current project. Update this table if filenames change.
Development Notes
- Keep HTML, CSS, and JavaScript separated where practical.
- Use shared CSS variables for the MultiClient design system.
- Keep the light and dark themes visually consistent.
- Use clear names for files, functions, and variables.
- Validate user input and handle errors visibly.
- Use locally stored, optimized image assets where practical.
- Do not show sample metrics, reviews, or provider claims as real data.
- Label demo-only behaviours clearly until they are connected to backend services.
Security and Data
The current prototype may use browser storage for non-sensitive demo preferences and sample application state. Browser storage is controlled by the user and is not a secure database.

Before production use, the application must implement and test:
- Server-side authentication and password hashing.
- Server-side role and ownership checks for every protected operation.
- Input validation and safe output handling.
- Secure session or token handling.
- Appropriate HTTP security headers and rate limiting.
- Protected environment variables and database credentials.
- Secure image upload validation and storage.
- Payment verification through the payment provider, if payments are introduced.
Never store plaintext passwords, payment-card details, authentication secrets, or private API keys in localStorage or committed source code.
Roadmap
- [x] Establish the initial HTML, CSS, and JavaScript homepage.
- [x] Set up the Node.js and Express development server.
- [ ] Complete and test all customer-facing pages.
- [ ] Complete and test merchant dashboard workflows.
- [ ] Complete and test administrator workflows.
- [ ] Finalize responsive layouts and theme consistency.
- [ ] Implement and test persistent MongoDB storage.
- [ ] Implement secure authentication and authorization.
- [ ] Implement and test complete booking workflows.
- [ ] Add verified payment integration, if required.
- [ ] Perform security, usability, and performance testing.
- [ ] Prepare production deployment.
Update the checklist as each item is genuinely completed and tested.
Contributing
This project is currently being developed as part of an industrial internship. Suggestions, bug reports, and improvements are welcome. Before submitting changes:
1. Explain the issue or proposed improvement.
2. Keep changes focused and consistent with the existing architecture.
3. Test affected pages and workflows.
4. Avoid committing secrets, generated dependencies, or unrelated files.
Author
Sangram Keshari Rout
B.Tech Student
Project: MultiClient — Multi-Client Service Marketplace
Internship Context
This project is being developed as part of the industrial internship program facilitated by upSkill Campus and The IoT Academy in collaboration with UniConverge Technologies Pvt. Ltd. (UCT).
License
No open-source license has been selected yet. Unless a license is added to this repository, all rights remain with the respective copyright holder. Obtain permission before reusing or redistributing the project code or assets.

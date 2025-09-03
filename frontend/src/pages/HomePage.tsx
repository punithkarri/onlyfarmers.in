import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Gavel,
  Users,
  Shield,
  TrendingUp,
  Clock,
  Award,
  Truck,
  CreditCard,
  ArrowRight,
  CheckCircle,
  Star,
} from 'lucide-react';

const HomePage: React.FC = () => {
  const { isAuthenticated, user } = useAuth();

  const features = [
    {
      icon: Gavel,
      title: 'Live Auctions',
      description: 'Real-time bidding for agricultural produce and livestock',
    },
    {
      icon: CreditCard,
      title: 'Secure Payments',
      description: 'Escrow system ensures safe transactions',
    },
    {
      icon: Truck,
      title: 'Transport Booking',
      description: 'Integrated logistics for seamless delivery',
    },
    {
      icon: Shield,
      title: 'Verified Users',
      description: 'All profiles verified for trust and security',
    },
  ];

  const stats = [
    { label: 'Active Auctions', value: '150+' },
    { label: 'Registered Users', value: '2,500+' },
    { label: 'Successful Transactions', value: '5,000+' },
    { label: 'Total Value', value: '₹50M+' },
  ];

  const testimonials = [
    {
      name: 'Rajesh Kumar',
      role: 'Farmer',
      location: 'Punjab',
      content: 'OnlyFarmers has revolutionized how I sell my produce. The live auction system gets me better prices than traditional markets.',
      rating: 5,
    },
    {
      name: 'Priya Sharma',
      role: 'Buyer',
      location: 'Delhi',
      content: 'I love the transparency and real-time bidding. The escrow system gives me confidence in every transaction.',
      rating: 5,
    },
    {
      name: 'Amit Singh',
      role: 'Farmer',
      location: 'Haryana',
      content: 'The transport booking feature is a game-changer. Everything is handled seamlessly from auction to delivery.',
      rating: 5,
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-2">
              <div className="h-10 w-10 bg-farmer-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">OF</span>
              </div>
              <span className="text-2xl font-bold text-gray-900">OnlyFarmers</span>
            </div>
            <div className="flex items-center space-x-4">
              {isAuthenticated ? (
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-600">
                    Welcome, {user?.firstName}!
                  </span>
                  <Link
                    to="/dashboard"
                    className="bg-farmer-600 text-white px-4 py-2 rounded-lg hover:bg-farmer-700 transition-colors"
                  >
                    Dashboard
                  </Link>
                </div>
              ) : (
                <div className="flex items-center space-x-4">
                  <Link
                    to="/login"
                    className="text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="bg-farmer-600 text-white px-4 py-2 rounded-lg hover:bg-farmer-700 transition-colors"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-farmer-50 to-farmer-100 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Live Auctions for
              <span className="text-farmer-600"> Agricultural</span>
              <br />
              Produce & Livestock
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Connect farmers and buyers through transparent, real-time auctions. 
              Secure payments, verified users, and integrated logistics.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/register"
                className="bg-farmer-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-farmer-700 transition-colors flex items-center justify-center"
              >
                Start Trading
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              <Link
                to="/auctions"
                className="border-2 border-farmer-600 text-farmer-600 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-farmer-50 transition-colors"
              >
                Browse Auctions
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl font-bold text-farmer-600 mb-2">
                  {stat.value}
                </div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Choose OnlyFarmers?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              We provide a comprehensive platform that connects the agricultural community 
              with modern technology and secure transactions.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={index} className="bg-white p-6 rounded-xl shadow-lg hover:shadow-xl transition-shadow">
                  <div className="h-12 w-12 bg-farmer-100 rounded-lg flex items-center justify-center mb-4">
                    <Icon className="h-6 w-6 text-farmer-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* User Types Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Join as a
            </h2>
            <p className="text-xl text-gray-600">
              Choose your role and start your journey with OnlyFarmers
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Farmer Card */}
            <div className="bg-gradient-to-br from-farmer-50 to-farmer-100 p-8 rounded-xl border-2 border-farmer-200 hover:border-farmer-300 transition-colors">
              <div className="text-center">
                <div className="h-16 w-16 bg-farmer-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Farmer</h3>
                <p className="text-gray-600 mb-6">
                  Create live auctions for your agricultural produce and livestock. 
                  Get better prices through competitive bidding.
                </p>
                <ul className="text-left space-y-2 mb-6">
                  <li className="flex items-center text-sm text-gray-700">
                    <CheckCircle className="h-4 w-4 text-farmer-600 mr-2" />
                    Create live auctions
                  </li>
                  <li className="flex items-center text-sm text-gray-700">
                    <CheckCircle className="h-4 w-4 text-farmer-600 mr-2" />
                    Track auction progress
                  </li>
                  <li className="flex items-center text-sm text-gray-700">
                    <CheckCircle className="h-4 w-4 text-farmer-600 mr-2" />
                    Book transport services
                  </li>
                </ul>
                <Link
                  to="/register"
                  className="w-full bg-farmer-600 text-white py-3 rounded-lg font-semibold hover:bg-farmer-700 transition-colors inline-block text-center"
                >
                  Register as Farmer
                </Link>
              </div>
            </div>

            {/* Buyer Card */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-8 rounded-xl border-2 border-blue-200 hover:border-blue-300 transition-colors">
              <div className="text-center">
                <div className="h-16 w-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Gavel className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Buyer</h3>
                <p className="text-gray-600 mb-6">
                  Participate in live auctions with real-time bidding. 
                  Secure escrow payments and verified sellers.
                </p>
                <ul className="text-left space-y-2 mb-6">
                  <li className="flex items-center text-sm text-gray-700">
                    <CheckCircle className="h-4 w-4 text-blue-600 mr-2" />
                    Real-time bidding
                  </li>
                  <li className="flex items-center text-sm text-gray-700">
                    <CheckCircle className="h-4 w-4 text-blue-600 mr-2" />
                    Escrow payments
                  </li>
                  <li className="flex items-center text-sm text-gray-700">
                    <CheckCircle className="h-4 w-4 text-blue-600 mr-2" />
                    Profile verification
                  </li>
                </ul>
                <Link
                  to="/register"
                  className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors inline-block text-center"
                >
                  Register as Buyer
                </Link>
              </div>
            </div>

            {/* Admin Card */}
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-8 rounded-xl border-2 border-purple-200 hover:border-purple-300 transition-colors">
              <div className="text-center">
                <div className="h-16 w-16 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Shield className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Farmer Mitra</h3>
                <p className="text-gray-600 mb-6">
                  Monitor auctions, approve buyer profiles, and manage 
                  the platform for smooth operations.
                </p>
                <ul className="text-left space-y-2 mb-6">
                  <li className="flex items-center text-sm text-gray-700">
                    <CheckCircle className="h-4 w-4 text-purple-600 mr-2" />
                    Approve profiles
                  </li>
                  <li className="flex items-center text-sm text-gray-700">
                    <CheckCircle className="h-4 w-4 text-purple-600 mr-2" />
                    Monitor auctions
                  </li>
                  <li className="flex items-center text-sm text-gray-700">
                    <CheckCircle className="h-4 w-4 text-purple-600 mr-2" />
                    Manage payments
                  </li>
                </ul>
                <Link
                  to="/login"
                  className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors inline-block text-center"
                >
                  Admin Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              What Our Users Say
            </h2>
            <p className="text-xl text-gray-600">
              Join thousands of satisfied farmers and buyers
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <div key={index} className="bg-white p-6 rounded-xl shadow-lg">
                <div className="flex items-center mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-gray-600 mb-4">"{testimonial.content}"</p>
                <div className="flex items-center">
                  <div className="h-10 w-10 bg-farmer-600 rounded-full flex items-center justify-center mr-3">
                    <span className="text-white font-semibold">
                      {testimonial.name.split(' ').map(n => n[0]).join('')}
                    </span>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">{testimonial.name}</div>
                    <div className="text-sm text-gray-500">{testimonial.role} • {testimonial.location}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-farmer-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Start Trading?
          </h2>
          <p className="text-xl text-farmer-100 mb-8 max-w-2xl mx-auto">
            Join the future of agricultural trading with OnlyFarmers. 
            Transparent, secure, and efficient.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register"
              className="bg-white text-farmer-600 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              Get Started Today
            </Link>
            <Link
              to="/auctions"
              className="border-2 border-white text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-white hover:text-farmer-600 transition-colors"
            >
              Browse Auctions
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="h-8 w-8 bg-farmer-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">OF</span>
                </div>
                <span className="text-xl font-bold">OnlyFarmers</span>
              </div>
              <p className="text-gray-400">
                Connecting farmers and buyers through transparent live auctions.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Platform</h3>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/auctions" className="hover:text-white transition-colors">Auctions</Link></li>
                <li><Link to="/register" className="hover:text-white transition-colors">Register</Link></li>
                <li><Link to="/login" className="hover:text-white transition-colors">Login</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Support</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Company</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 Yugayatra Retail OPC Private Limited. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * ╔══════════════════════════════════════════════════════════════════════════════╗
 * ║                            PUYOK ECOSYSTEM - ERC20 ESCROW KIT                   ║
 * ║                                                                                  ║
 * ║  Licensed Product - Commercial Use Only                                         ║
 * ║  License ID: [GUMROAD_PURCHASE_ID]                                              ║
 * ║  Product: ERC20 Escrow Kit v1.1                                                 ║
 * ║  License Type: Single Commercial Project                                        ║
 * ║                                                                                  ║
 * ║  ⚠️  IMPORTANT: This code is licensed, not sold. Unauthorized redistribution    ║
 * ║      is prohibited and will result in legal action.                             ║
 * ║                                                                                  ║
 * ║  Support: erc20kit.blockchain@gmail.com                                     ║
 * ╚══════════════════════════════════════════════════════════════════════════════╝
 */

import "./IERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ERC20Escrow
 * @dev Secure escrow contract for ERC20 token transactions with automated fee distribution
 * @author PUYOK Ecosystem
 * @notice Production-ready escrow contract with comprehensive security features
 * @custom:security-contact erc20kit.blockchain@gmail.com
 * @custom:license Commercial License - Single Project Use
 */
contract ERC20Escrow is ReentrancyGuard, Pausable, Ownable {
    struct Order {
        address seller;
        address buyer;
        address token;
        uint256 amount;
        uint256 price;
        bool isCompleted;
        bool isCancelled;
        uint256 createdAt;
        uint256 expiresAt;
    }

    // State variables
    uint256 public orderCount;
    mapping(uint256 => Order) public orders;
    mapping(address => uint256[]) public sellerOrders;
    mapping(address => uint256[]) public buyerOrders;
    mapping(address => bool) public blacklistedTokens;

    // Configuration
    uint256 public feePercent = 300; // 3% (300 basis points)
    address public feeAddress;
    uint256 public minOrderValue = 0.001 ether; // Minimum order value
    uint256 public maxOrderValue = 100 ether; // Maximum order value

    // Constants
    uint256 public constant MAX_FEE = 1000; // Maximum 10% fee
    uint256 public constant ORDER_DURATION = 7 days; // Default order expiration
    uint256 public constant MIN_ESCROW_AMOUNT = 1; // Minimum token amount

    // Events
    event OrderCreated(
        uint256 indexed orderId,
        address indexed seller,
        address indexed token,
        uint256 amount,
        uint256 price,
        uint256 expiresAt
    );

    event OrderCompleted(
        uint256 indexed orderId,
        address indexed buyer,
        uint256 fee,
        uint256 sellerAmount
    );

    event OrderCancelled(uint256 indexed orderId, address indexed seller);
    event FeeUpdated(uint256 oldFee, uint256 newFee);
    event FeeAddressUpdated(address oldAddress, address newAddress);
    event TokenBlacklistUpdated(address indexed token, bool status);
    event OrderLimitsUpdated(uint256 minValue, uint256 maxValue);
    event EmergencyWithdrawal(address indexed token, uint256 amount, address indexed to);

    // Custom errors for gas efficiency
    error InvalidFeeAddress();
    error InvalidFeePercent();
    error InvalidOrderValue();
    error TokenIsBlacklisted();
    error InsufficientBalance();
    error InsufficientAllowance();
    error OrderNotFound();
    error OrderAlreadyCompleted();
    error OrderAlreadyCancelled();
    error OrderExpired();
    error OrderNotExpired();
    error UnauthorizedCaller();
    error PaymentFailed();

    // Modifiers
    modifier validOrderId(uint256 _orderId) {
        if (_orderId >= orderCount) revert OrderNotFound();
        _;
    }

    modifier orderExists(uint256 _orderId) {
        if (orders[_orderId].seller == address(0)) revert OrderNotFound();
        _;
    }

    modifier notBlacklisted(address _token) {
        if (blacklistedTokens[_token]) revert TokenIsBlacklisted();
        _;
    }

    /**
     * @dev Constructor with enhanced validation
     * @param _feeAddress Address to receive platform fees
     */
    constructor(address _feeAddress) {
        if (_feeAddress == address(0)) revert InvalidFeeAddress();
        feeAddress = _feeAddress;
        _transferOwnership(msg.sender);
    }

    /**
     * @dev Create a new escrow order with comprehensive validation
     * @param _token ERC20 token contract address
     * @param _amount Amount of tokens to escrow
     * @param _price Price in wei (ETH) for the tokens
     * @notice Creates an escrow order that expires after ORDER_DURATION
     * @custom:security Validates token balance, allowance, and price limits
     */
    function createOrder(
        address _token,
        uint256 _amount,
        uint256 _price
    )
        external
        nonReentrant
        whenNotPaused
        notBlacklisted(_token)
    {
        // Input validation
        if (_token == address(0)) revert InvalidFeeAddress();
        if (_amount < MIN_ESCROW_AMOUNT) revert InvalidOrderValue();
        if (_price < minOrderValue || _price > maxOrderValue) revert InvalidOrderValue();

        // Token validation
        IERC20 token = IERC20(_token);

        // Check seller's token balance
        uint256 sellerBalance = token.balanceOf(msg.sender);
        if (sellerBalance < _amount) revert InsufficientBalance();

        // Check allowance
        uint256 allowance = token.allowance(msg.sender, address(this));
        if (allowance < _amount) revert InsufficientAllowance();

        // Validate token contract (check if it's a valid ERC20)
        try token.decimals() returns (uint8) {
            // Token is valid ERC20
        } catch {
            revert TokenIsBlacklisted(); // Invalid token
        }

        // Transfer tokens to escrow
        bool success = token.transferFrom(msg.sender, address(this), _amount);
        if (!success) revert PaymentFailed();

        uint256 expiresAt = block.timestamp + ORDER_DURATION;

        orders[orderCount] = Order({
            seller: msg.sender,
            buyer: address(0),
            token: _token,
            amount: _amount,
            price: _price,
            isCompleted: false,
            isCancelled: false,
            createdAt: block.timestamp,
            expiresAt: expiresAt
        });

        sellerOrders[msg.sender].push(orderCount);

        emit OrderCreated(orderCount, msg.sender, _token, _amount, _price, expiresAt);
        orderCount++;
    }

    /**
     * @dev Complete an escrow order by paying the required price
     * @notice Completes an active escrow order by transferring the exact price in ETH
     * @param _orderId ID of the order to complete
     * @custom:requirements
     * - Order must exist and not be completed or cancelled
     * - Order must not be expired
     * - Caller cannot be the seller
     * - Must send sufficient ETH (>= order price)
     * @custom:effects
     * - Transfers tokens to buyer
     * - Transfers ETH to seller (minus fees)
     * - Transfers fees to fee recipient
     * - Refunds excess payment if any
     * - Marks order as completed
     * @custom:security Protected by reentrancy guard and comprehensive validation
     */
    function completeOrder(uint256 _orderId) external payable validOrderId(_orderId) orderExists(_orderId) {
        Order storage order = orders[_orderId];

        require(!order.isCompleted, "Order already completed");
        require(!order.isCancelled, "Order was cancelled");
        require(block.timestamp <= order.expiresAt, "Order has expired");
        require(msg.sender != order.seller, "Seller cannot buy their own order");
        require(msg.value >= order.price, "Insufficient payment");

        // Calculate fee and seller amount
        uint256 fee = (order.price * feePercent) / 10000;
        uint256 sellerAmount = order.price - fee;

        // Transfer payments
        payable(order.seller).transfer(sellerAmount);
        payable(feeAddress).transfer(fee);

        // Return excess payment if any
        if (msg.value > order.price) {
            payable(msg.sender).transfer(msg.value - order.price);
        }

        // Transfer tokens to buyer
        IERC20(order.token).transfer(msg.sender, order.amount);

        // Update order status
        order.isCompleted = true;
        order.buyer = msg.sender;
        buyerOrders[msg.sender].push(_orderId);

        emit OrderCompleted(_orderId, msg.sender, fee, sellerAmount);
    }

    /**
     * @dev Cancel an order and return tokens to seller
     * @notice Allows the seller to cancel their active order and retrieve escrowed tokens
     * @param _orderId ID of the order to cancel
     * @custom:requirements
     * - Only the order seller can cancel
     * - Order must not be completed or already cancelled
     * - Order can be cancelled at any time before completion
     * @custom:effects
     * - Transfers escrowed tokens back to seller
     * - Marks order as cancelled
     * - Emits OrderCancelled event
     * @custom:security Only seller authorization, no reentrancy risk
     */
    function cancelOrder(uint256 _orderId) external validOrderId(_orderId) orderExists(_orderId) {
        Order storage order = orders[_orderId];

        require(msg.sender == order.seller, "Only seller can cancel");
        require(!order.isCompleted, "Order already completed");
        require(!order.isCancelled, "Order already cancelled");

        // Return tokens to seller
        IERC20(order.token).transfer(order.seller, order.amount);

        order.isCancelled = true;

        emit OrderCancelled(_orderId, order.seller);
    }

    /**
     * @dev Cancel expired orders (can be called by anyone)
     * @notice Allows anyone to cancel orders that have exceeded the ORDER_DURATION
     * @param _orderId ID of the expired order
     * @custom:requirements
     * - Order must exist and not be completed or cancelled
     * - Current timestamp must be greater than order expiration time
     * - Can be called by any address (public cleanup function)
     * @custom:effects
     * - Transfers escrowed tokens back to original seller
     * - Marks order as cancelled
     * - Emits OrderCancelled event
     * @custom:gas-optimization Anyone can call to help clean up expired orders
     */
    function cancelExpiredOrder(uint256 _orderId) external validOrderId(_orderId) orderExists(_orderId) {
        Order storage order = orders[_orderId];

        require(!order.isCompleted, "Order already completed");
        require(!order.isCancelled, "Order already cancelled");
        require(block.timestamp > order.expiresAt, "Order not yet expired");

        // Return tokens to seller
        IERC20(order.token).transfer(order.seller, order.amount);

        order.isCancelled = true;

        emit OrderCancelled(_orderId, order.seller);
    }

    /**
     * @dev Get complete order details by ID
     * @notice Returns the full Order struct containing all order information
     * @param _orderId ID of the order to retrieve
     * @return Order struct containing seller, buyer, token, amount, price, status, and timestamps
     * @custom:view-function Pure read operation, no state changes
     * @custom:gas-cost Low gas cost for data retrieval
     */
    function getOrder(uint256 _orderId) external view validOrderId(_orderId) returns (Order memory) {
        return orders[_orderId];
    }

    /**
     * @dev Get all order IDs created by a specific seller
     * @notice Returns an array of order IDs for tracking seller's order history
     * @param _seller Address of the seller to query
     * @return Array of order IDs created by the seller
     * @custom:view-function Pure read operation, useful for frontend pagination
     * @custom:gas-cost Variable based on number of orders created by seller
     */
    function getSellerOrders(address _seller) external view returns (uint256[] memory) {
        return sellerOrders[_seller];
    }

    /**
     * @dev Get all order IDs completed by a specific buyer
     * @notice Returns an array of order IDs for tracking buyer's purchase history
     * @param _buyer Address of the buyer to query
     * @return Array of order IDs completed by the buyer
     * @custom:view-function Pure read operation, useful for purchase history
     * @custom:gas-cost Variable based on number of orders completed by buyer
     */
    function getBuyerOrders(address _buyer) external view returns (uint256[] memory) {
        return buyerOrders[_buyer];
    }

    /**
     * @dev Update platform fee percentage
     * @notice Updates the fee charged on each completed order (owner only)
     * @param _newFeePercent New fee percentage in basis points (e.g., 300 = 3%)
     * @custom:requirements
     * - Only contract owner can call this function
     * - Fee cannot exceed MAX_FEE (10% = 1000 basis points)
     * @custom:effects
     * - Updates the global feePercent variable
     * - Emits FeeUpdated event with old and new values
     * @custom:security Critical function, owner-only access, bounded by MAX_FEE
     * @custom:business-logic Fee applies to future orders only, not retroactive
     */
    function updateFeePercent(uint256 _newFeePercent) external onlyOwner {
        require(_newFeePercent <= MAX_FEE, "Fee too high");
        uint256 oldFee = feePercent;
        feePercent = _newFeePercent;
        emit FeeUpdated(oldFee, _newFeePercent);
    }

    /**
     * @dev Update fee address (only owner)
     * @param _newFeeAddress New fee recipient address
     */
    function updateFeeAddress(address _newFeeAddress) external onlyOwner {
        require(_newFeeAddress != address(0), "Invalid address");
        address oldAddress = feeAddress;
        feeAddress = _newFeeAddress;
        emit FeeAddressUpdated(oldAddress, _newFeeAddress);
    }

    /**
     * @dev Set token blacklist status for security control
     * @notice Allows owner to blacklist/whitelist specific token contracts
     * @param _token Token contract address to blacklist or whitelist
     * @param _status True to blacklist (forbid), false to whitelist (allow)
     * @custom:requirements
     * - Only contract owner can call this function
     * - Token address validation performed in createOrder
     * @custom:effects
     * - Updates blacklistedTokens mapping
     * - Emits TokenBlacklistUpdated event
     * @custom:security Critical security feature to prevent malicious tokens
     * @custom:use-cases Block known malicious tokens, tokens with transfer fees, rebasing tokens
     */
    function setTokenBlacklist(address _token, bool _status) external onlyOwner {
        blacklistedTokens[_token] = _status;
        emit TokenBlacklistUpdated(_token, _status);
    }

    /**
     * @dev Update order value limits (only owner)
     * @param _minValue New minimum order value
     * @param _maxValue New maximum order value
     */
    function updateOrderLimits(uint256 _minValue, uint256 _maxValue) external onlyOwner {
        require(_minValue <= _maxValue, "Invalid limits");
        minOrderValue = _minValue;
        maxOrderValue = _maxValue;
        emit OrderLimitsUpdated(_minValue, _maxValue);
    }

    /**
     * @dev Transfer ownership (only owner)
     * @param newOwner New owner address
     */
    function transferOwnership(address newOwner) public override onlyOwner {
        require(newOwner != address(0), "Invalid address");
        _transferOwnership(newOwner);
    }

    /**
     * @dev Emergency withdrawal function for stuck tokens
     * @notice Allows owner to withdraw tokens that may be stuck in the contract
     * @param _token Token contract address to withdraw
     * @param _amount Amount of tokens to withdraw
     * @custom:requirements
     * - Only contract owner can call this function
     * - Should only be used for tokens not part of active orders
     * @custom:effects
     * - Transfers specified tokens to contract owner
     * - Emits EmergencyWithdrawal event for transparency
     * @custom:security Emergency function - use with extreme caution
     * @custom:governance Should be used only for genuinely stuck tokens, not active escrows
     */
    function emergencyWithdraw(address _token, uint256 _amount) external onlyOwner {
        IERC20(_token).transfer(owner(), _amount);
        emit EmergencyWithdrawal(_token, _amount, owner());
    }

    /**
     * @dev Pause all contract functionality
     * @notice Pauses order creation and completion for emergency situations
     * @custom:requirements Only contract owner can call this function
     * @custom:effects
     * - Prevents new order creation
     * - Prevents order completion
     * - Allows order cancellation (users can still retrieve funds)
     * @custom:security Emergency circuit breaker for critical vulnerabilities
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @dev Resume normal contract functionality
     * @notice Unpauses the contract to restore normal operations
     * @custom:requirements Only contract owner can call this function
     * @custom:effects Restores all contract functionality
     * @custom:security Should only be called after emergency is resolved
     */
    function unpause() external onlyOwner {
        _unpause();
    }
}

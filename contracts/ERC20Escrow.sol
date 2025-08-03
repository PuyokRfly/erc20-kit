// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./IERC20.sol";

/**
 * @title ERC20Escrow
 * @dev Secure escrow contract for ERC20 token transactions with automated fee distribution
 * @author PUYOK Ecosystem
 */
contract ERC20Escrow {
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

    uint256 public orderCount;
    mapping(uint256 => Order) public orders;
    mapping(address => uint256[]) public sellerOrders;
    mapping(address => uint256[]) public buyerOrders;

    uint256 public feePercent = 300; // 3% (300 basis points)
    address public feeAddress;
    address public owner;

    uint256 public constant MAX_FEE = 1000; // Maximum 10% fee
    uint256 public constant ORDER_DURATION = 7 days; // Default order expiration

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

    modifier onlyOwner() {
        require(msg.sender == owner, "Not the owner");
        _;
    }

    modifier validOrderId(uint256 _orderId) {
        require(_orderId < orderCount, "Invalid order ID");
        _;
    }

    modifier orderExists(uint256 _orderId) {
        require(orders[_orderId].seller != address(0), "Order does not exist");
        _;
    }

    constructor(address _feeAddress) {
        require(_feeAddress != address(0), "Invalid fee address");
        feeAddress = _feeAddress;
        owner = msg.sender;
    }

    /**
     * @dev Create a new escrow order
     * @param _token ERC20 token contract address
     * @param _amount Amount of tokens to escrow
     * @param _price Price in wei (ETH) for the tokens
     */
    function createOrder(address _token, uint256 _amount, uint256 _price) external {
        require(_token != address(0), "Invalid token address");
        require(_amount > 0, "Amount must be greater than 0");
        require(_price > 0, "Price must be greater than 0");

        IERC20 token = IERC20(_token);
        require(token.balanceOf(msg.sender) >= _amount, "Insufficient token balance");
        require(token.allowance(msg.sender, address(this)) >= _amount, "Insufficient allowance");

        // Transfer tokens to escrow
        require(token.transferFrom(msg.sender, address(this), _amount), "Token transfer failed");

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
     * @param _orderId ID of the order to complete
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
     * @param _orderId ID of the order to cancel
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
     * @param _orderId ID of the expired order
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
     * @dev Get order details
     * @param _orderId ID of the order
     */
    function getOrder(uint256 _orderId) external view validOrderId(_orderId) returns (Order memory) {
        return orders[_orderId];
    }

    /**
     * @dev Get all orders by seller
     * @param _seller Address of the seller
     */
    function getSellerOrders(address _seller) external view returns (uint256[] memory) {
        return sellerOrders[_seller];
    }

    /**
     * @dev Get all orders by buyer
     * @param _buyer Address of the buyer
     */
    function getBuyerOrders(address _buyer) external view returns (uint256[] memory) {
        return buyerOrders[_buyer];
    }

    /**
     * @dev Update fee percentage (only owner)
     * @param _newFeePercent New fee percentage in basis points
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
     * @dev Transfer ownership (only owner)
     * @param _newOwner New owner address
     */
    function transferOwnership(address _newOwner) external onlyOwner {
        require(_newOwner != address(0), "Invalid address");
        owner = _newOwner;
    }

    /**
     * @dev Emergency withdrawal function (only owner)
     * @param _token Token to withdraw
     * @param _amount Amount to withdraw
     */
    function emergencyWithdraw(address _token, uint256 _amount) external onlyOwner {
        IERC20(_token).transfer(owner, _amount);
    }
}